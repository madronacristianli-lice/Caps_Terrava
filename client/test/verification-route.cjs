const assert = require('node:assert/strict')
const React = require('react')
const { renderToString } = require('react-dom/server')
const { MemoryRouter } = require('react-router-dom')
const esbuild = require('esbuild')
const Module = require('node:module')
const path = require('node:path')

async function run() {
  const bundle = await esbuild.build({
    entryPoints: [path.join(__dirname, '../src/App.jsx')], bundle: true,
    platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-router-dom'],
    plugins: [{ name: 'route-fixtures', setup(build) {
      build.onResolve({ filter: /^\.\// }, (args) => ({ path: args.path, namespace: 'fixture' }))
      build.onLoad({ filter: /.*/, namespace: 'fixture' }, (args) => ({
        loader: 'js', contents: args.path.includes('AuthContext')
          ? 'export const useAuth = () => global.__verificationRouteUser'
          : `import React from 'react'; export default function Fixture() { return React.createElement('div', null, ${JSON.stringify(args.path.includes('VerifyEmail') ? 'VERIFICATION_PAGE' : 'OTHER_PAGE')}) }`
      }))
    }}]
  })
  const loaded = new Module(path.join(__dirname, 'route-fixture.cjs'), module)
  loaded.filename = path.join(__dirname, 'route-fixture.cjs')
  loaded.paths = module.paths
  loaded._compile(bundle.outputFiles[0].text, loaded.filename)
  const App = loaded.exports.default
  for (const user of [null, { role: 'admin' }, { role: 'seller' }, { role: 'buyer' }, { role: 'seller', must_change_password: true }]) {
    global.__verificationRouteUser = { user }
    const html = renderToString(React.createElement(MemoryRouter, { initialEntries: ['/verify-email?email=seller%40example.com'] }, React.createElement(App)))
    assert.match(html, /VERIFICATION_PAGE/, `verification page should render for ${user?.role || 'signed-out user'}`)
  }
  console.log('Verification route works for signed-out, admin, seller, buyer, and password-change sessions.')
}

run().catch((error) => { console.error(error); process.exitCode = 1 })
