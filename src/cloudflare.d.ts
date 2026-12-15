// just enough of the workers runtime for this app, so it needs no extra types package
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
