// Web authentication is intentionally kept in React memory.
// Reloading or closing a browser tab requires signing in again.
// Never put bearer tokens or database credentials in browser storage.
export async function readAccessToken():Promise<string|null>{return null}
export async function saveAccessToken(_token:string):Promise<void>{}
export async function clearAccessToken():Promise<void>{}
