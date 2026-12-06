import compression from 'compression';
import cors from 'cors';
import express from 'express';
import { readFileSync } from 'fs';
import http from 'http';

import path from 'path';
import {
  debounceTime,
  lastValueFrom,
  Observable,
  Subscription,
  take,
  timeout,
} from 'rxjs';
import { Server } from 'socket.io';

//MTS
import expressListEndpoints from "express-list-endpoints";

import { CONFIG } from './config.js';
import getNetworkInfo from './data/network.js';
import { getDynamicServerInfo } from './dynamic-info.js';

import {
  setupHostSpecific,
  setupNetworking,
  tearDownHostSpecific,
} from './setup.js';
import {
  getCachedServerInfo,
  getEndPoints,
  getStaticServerInfo,
  getStaticServerInfoObs,
  loadInfo,
  loadStaticServerInfo,
} from './static-info.js';


const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: CONFIG.disable_integrations
    ? {}
    : {
        origin: '*',
      },
});

if (!CONFIG.disable_integrations) {
  app.use(cors());
}

app.use(compression());

// Allow integrations
if (!CONFIG.disable_integrations) {
  const getVersionFile = () => {
    const versionFile: string = path.join(import.meta.dirname, '../version.json')
    try {
      return JSON.parse(
        readFileSync(versionFile, 'utf-8')
      );
    } catch (e) {
      console.warn(
        `Version file ${versionFile} not found. This is normal on from-source builds.`
      );
      return {};
    }
  };

  const versionFile = getVersionFile();

  
  app.get('/config', (_, res) => {
    res.send({
      config: {
        ...CONFIG,
        overrides: undefined,
      },
      version: versionFile.version,
      buildhash: versionFile.buildhash,
    });
  });
  app.get('/info', (_, res) => {
    res.send({ ...getStaticServerInfo(), config: undefined });
  });
  // partial serverStatic Info, for ease of use
  app.get('/cpu', (_, res) => {
    res.send({ ...getCachedServerInfo('cpu'), config: undefined });
  });
  app.get('/gpu', (_, res) => {
    res.send({ ...getCachedServerInfo('gpu'), config: undefined });
  });
  app.get('/network', (_, res) => {
    res.send({ ...getCachedServerInfo('network'), config: undefined });
  });
  app.get('/os', (_, res) => {
    res.send({ ...getCachedServerInfo('os'), config: undefined });
  });
  app.get('/ram', (_, res) => {
    res.send({ ...getCachedServerInfo('ram'), config: undefined });
  });
  app.get('/storage', (_, res) => {
    res.send({ ...getCachedServerInfo('storage'), config: undefined });
  });

}

// Launch the server
server.listen(CONFIG.port, async () => {
  console.log('Server started on *:' + CONFIG.port);

  await setupHostSpecific();
  await setupNetworking();
  await loadStaticServerInfo();
  const obs = getDynamicServerInfo();

  // Allow integrations
  if (!CONFIG.disable_integrations) {
    const getCurrentValue = async <T>(
      subj: Observable<T>
    ): Promise<T | undefined> => {
      try {
        return await lastValueFrom(
          subj.pipe(debounceTime(0), timeout({ first: 20000 }), take(1))
        );
      } catch (e) {
        return undefined;
      }
    };

    app.get('/load/cpu', async (_, res) => {
      res.send(await getCurrentValue(obs.cpu));
    });
    app.get('/load/ram', async (_, res) => {
      res.send({ load: await getCurrentValue(obs.ram) });
    });
    app.get('/load/storage', async (_, res) => {
      res.send(await getCurrentValue(obs.storage));
    });
    app.get('/load/network', async (_, res) => {
      res.send(await getCurrentValue(obs.network));
    });
    app.get('/load/gpu', async (_, res) => {
      res.send(await getCurrentValue(obs.gpu));
    });
  }
  // add a 404 for non-existant-routes
  app.get('*', function(req, res){
    res.status(404).send({ "message": "Not Found"});
  })

  // MTS
  console.log(expressListEndpoints(app))

  // Send current system status
  io.on('connection', socket => {
    const subscriptions: Subscription[] = [];

    subscriptions.push(
      getStaticServerInfoObs().subscribe(staticInfo => {
        socket.emit('static-info', staticInfo);
      })
    );

    subscriptions.push(
      obs.cpu.subscribe(cpu => {
        socket.emit('cpu-load', cpu);
      })
    );

    subscriptions.push(
      obs.ram.subscribe(ram => {
        socket.emit('ram-load', ram);
      })
    );

    subscriptions.push(
      obs.storage.subscribe(async storage => {
        socket.emit('storage-load', storage);
      })
    );

    subscriptions.push(
      obs.network.subscribe(async network => {
        socket.emit('network-load', network);
      })
    );

    subscriptions.push(
      obs.gpu.subscribe(async gpu => {
        socket.emit('gpu-load', gpu);
      })
    );

    socket.on('disconnect', () => {
      subscriptions.forEach(sub => sub.unsubscribe());
    });
  });

  if (CONFIG.widget_list.includes('network')) {
    try {
      await loadInfo('network', () => getNetworkInfo.speedTest(true), true);
    } catch (e) {
      console.warn(e);
    }

    obs.speedTest.subscribe({
      error: e => console.warn(e),
    });
  }
});

server.on('error', console.error);

process.on('uncaughtException', e => {
  console.error(e);
  tearDownHostSpecific();
  process.exit(1);
});

process.on('unhandledRejection', e => {
  console.error(e);
  tearDownHostSpecific();
  process.exit(1);
});

process.on('SIGINT', () => {
  console.info('SIGINT signal received.');
  process.exit(0);
});
