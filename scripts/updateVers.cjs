const { exec } = require("child_process");
const pkg = require("../package.json")

const fs = require("fs")

function main() {
  exec("git rev-parse HEAD",(err, stdout, stderr) => {
    if (err)
      throw new Error(err,stderr)
    const versionJSON= `{"version": "${pkg.version}", "buildhash": "${stdout.split("\n")[0]}"}`
    fs.writeFileSync(process.argv[2], versionJSON)
    // process.stdout.write(
    //   `{"version": "${pkg.version}", "buildhash": "${stdout.split("\n")[0]}"}`
    // );
  })

}
main()