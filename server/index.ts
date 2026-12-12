import { createServer } from "node:http"
import { createApi } from "./api.ts"

createServer(createApi(process.env)).listen(Number(process.env.PORT || 3000))
