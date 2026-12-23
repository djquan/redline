import { createServer } from 'node:http';
import { relay } from './relay.ts';

createServer(relay()).listen(8081);
