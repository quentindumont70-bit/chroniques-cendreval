// Direct launch for a dedicated local instance behind approved HTTPS.
// Never expose or copy the configured database. Keep secrets in the service manager.
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { makePassationServer } from "./guest-server.mjs";
const {TOURNEE_INVITE_ORIGIN:origin,TOURNEE_INVITE_OWNER:rawOwnerToken,
  TOURNEE_INVITE_OWNER_ORIGIN:ownerOrigin,TOURNEE_INVITE_PEPPER:rawPepper,TOURNEE_INVITE_DATABASE:path}=process.env;
const port=Number(process.env.PORT??"8769");
if(!path||!isAbsolute(path)||!Number.isInteger(port)||port<1024||port>65535)throw TypeError("Base locale absolue et port valide requis.");
process.umask(0o077);
const db=new DatabaseSync(path);
try{
  const server=await makePassationServer({origin,ownerOrigin,rawOwnerToken,rawPepper,db});
  const schema=await readFile(new URL("../../drizzle/0000_tournee_guest_invites.sql",import.meta.url),"utf8");
  db.exec(schema.replace("--> statement-breakpoint",""));
  server.on("close",()=>db.close());
  for(const name of ["SIGINT","SIGTERM"])process.once(name,()=>{
    server.close();server.closeAllConnections();
  });
  server.listen(port,"127.0.0.1",()=>console.log("Passation : service local prêt."));
}catch(error){db.close();throw error}
