import { randomInt, randomBytes, scryptSync } from 'node:crypto'
const pin = Array.from({length: 14}, () => randomInt(10)).join('')
const salt = randomBytes(16)
console.log('PIN (keep private):', pin)
console.log('KEYNOTE_PIN_HASH=' + salt.toString('hex') + ':' + scryptSync(pin, salt, 64).toString('hex'))
