// `import.meta.env.DEV` is replaced by Vite in every module of a Start build, this package's
// included, which the Start plugin bundles (`ssr.noExternal`). Declared here because this package
// does not depend on Vite's client types. Optional, because outside Vite nothing defines it.
interface ImportMeta {
  readonly env?: { readonly DEV?: boolean };
}
