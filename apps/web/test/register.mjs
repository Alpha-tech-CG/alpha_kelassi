// Active les crochets de résolution TS pour node --test (voir ts-resolve-hooks.mjs).
import { register } from 'node:module'

register('./ts-resolve-hooks.mjs', import.meta.url)
