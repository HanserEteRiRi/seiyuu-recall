import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const fixture = process.argv.includes('--fixture')
const input = fixture ? '.cache/wintest/fixture' : 'dist'
const output = fixture ? '.cache/wintest/fixture.exe' : 'release/不背声优.exe'
const sdk = '.cache/sdk'
const pkg = sdk + '/webview.nupkg'
const version = '1.0.3537.50'
const digest = '5ea526bbd728adda0da4d31219267e96460494a427e4894c4e09d9f320f4b9aa'
const sha = data => createHash('sha256').update(data).digest('hex')
const run = (file, ...args) => {
  const result = spawnSync(file, args, { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(file + ' failed (' + result.status + ')')
}
if (!existsSync(input + '/index.html')) throw Error('Missing ' + input + '/index.html')
mkdirSync(sdk, { recursive: true })
mkdirSync('release', { recursive: true })
if (!existsSync(pkg)) {
  const response = await fetch('https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/' + version + '/microsoft.web.webview2.' + version + '.nupkg')
  if (!response.ok) throw Error('WebView2 SDK HTTP ' + response.status)
  const data = Buffer.from(await response.arrayBuffer())
  if (sha(data) !== digest) throw Error('WebView2 SDK checksum mismatch')
  writeFileSync(pkg, data)
}
if (sha(readFileSync(pkg)) !== digest) throw Error('WebView2 SDK checksum mismatch')
run('python', '-c', `
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import sys
sdk, root = map(Path, sys.argv[1:])
with ZipFile(sdk / 'webview.nupkg') as package:
    (sdk / 'WebView2-LICENSE.txt').write_bytes(package.read('LICENSE.txt'))
    for path in ['lib/net462/Microsoft.Web.WebView2.Core.dll', 'lib/net462/Microsoft.Web.WebView2.WinForms.dll', 'runtimes/win-x64/native/WebView2Loader.dll']:
        (sdk / Path(path).name).write_bytes(package.read(path))
with ZipFile(sdk / 'site.zip', 'w') as site:
    site.write(sdk / 'WebView2-LICENSE.txt', 'licenses/WebView2-LICENSE.txt', ZIP_DEFLATED)
    for name in ['react','react-dom','scheduler','lucide-react']:
        site.write(Path('node_modules') / name / 'LICENSE', 'licenses/' + name + '.txt', ZIP_DEFLATED)
    for path in sorted(root.rglob('*')):
        if path.is_file():
            method = ZIP_DEFLATED if path.suffix.lower() in {'.js','.html','.css','.json','.svg','.txt','.mjs'} else ZIP_STORED
            site.write(path, path.relative_to(root).as_posix(), method)
`, sdk, input)

const loaderHash = sha(readFileSync(sdk + '/WebView2Loader.dll'))
writeFileSync(sdk + '/Sdk.cs', 'static class Sdk { internal const string LoaderHash = "' + loaderHash + '"; }')
const assemblies = ['Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll']
run(join(process.env.WINDIR, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),
  '/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/codepage:65001',
  '/win32manifest:desktop/app.manifest', '/out:' + output,
  ...(existsSync('desktop/icon.ico') ? ['/win32icon:desktop/icon.ico'] : []),
  '/reference:System.IO.Compression.dll',
  ...assemblies.map(name => '/reference:' + sdk + '/' + name),
  ...[...assemblies, 'WebView2Loader.dll', 'site.zip'].map(name => '/resource:' + sdk + '/' + name + ',' + name),
  join(sdk, 'Sdk.cs'), join('desktop', 'Program.cs'))
console.log(output)
