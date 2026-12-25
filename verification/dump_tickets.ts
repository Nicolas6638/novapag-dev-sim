import { SPRINT_1_TICKETS } from '../src/data/tracks/python/sprint1';
import { SPRINT_2_TICKETS } from '../src/data/tracks/python/sprint2';

const tickets = [...SPRINT_1_TICKETS, ...SPRINT_2_TICKETS];
console.log(JSON.stringify(tickets));
