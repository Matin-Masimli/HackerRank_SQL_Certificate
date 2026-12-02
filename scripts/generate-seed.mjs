#!/usr/bin/env node
/**
 * Deterministic seed generator for querylab_db.
 *
 * Every run with the same SEED produces byte-identical output, so lessons and
 * exercise solutions always see the same data. Run with:  npm run seed
 * Output: database/seed.sql
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SEED = 20241202
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'database', 'seed.sql')

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32) and helpers
// ---------------------------------------------------------------------------
function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rng = mulberry32(SEED)
const int = (min, max) => min + Math.floor(rng() * (max - min + 1))
const pick = (arr) => arr[Math.floor(rng() * arr.length)]
const chance = (p) => rng() < p
function weighted(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rng() * total
  for (let i = 0; i < items.length; i++) {
    r -= weights[i]
    if (r < 0) return items[i]
  }
  return items[items.length - 1]
}
function shuffle(arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Dates are handled as day numbers (UTC) to avoid any timezone effects.
const DAY = 86400000
const toDay = (iso) => Math.round(Date.parse(iso + 'T00:00:00Z') / DAY)
const fromDay = (d) => new Date(d * DAY).toISOString().slice(0, 10)

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------
const GEO = [
  ['United States', ['New York', 'Chicago', 'Austin', 'Seattle', 'Boston', 'Denver'], 30],
  ['United Kingdom', ['London', 'Manchester', 'Leeds', 'Bristol'], 14],
  ['Germany', ['Berlin', 'Munich', 'Hamburg', 'Cologne'], 12],
  ['Canada', ['Toronto', 'Vancouver', 'Montreal'], 9],
  ['France', ['Paris', 'Lyon', 'Marseille'], 8],
  ['Australia', ['Sydney', 'Melbourne', 'Brisbane'], 7],
  ['Spain', ['Madrid', 'Barcelona', 'Valencia'], 6],
  ['Netherlands', ['Amsterdam', 'Rotterdam', 'Utrecht'], 5],
  ['Japan', ['Tokyo', 'Osaka'], 4],
  ['India', ['Mumbai', 'Bangalore', 'Delhi'], 3],
  ['Brazil', ['Sao Paulo', 'Rio de Janeiro'], 2],
]

const FIRST = ['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'David', 'Elizabeth',
  'William', 'Susan', 'Richard', 'Jessica', 'Joseph', 'Sarah', 'Thomas', 'Karen', 'Daniel', 'Nancy', 'Matthew', 'Lisa',
  'Anthony', 'Emma', 'Mark', 'Olivia', 'Paul', 'Sophia', 'Steven', 'Mia', 'Andrew', 'Chloe', 'Kevin', 'Grace', 'Brian',
  'Hannah', 'Lucas', 'Laura', 'Noah', 'Amelia', 'Ethan', 'Isabella', 'Liam', 'Ava', 'Mateo', 'Lucia', 'Hiroshi', 'Yuki',
  'Arjun', 'Priya', 'Lukas', 'Lena', 'Pierre', 'Camille', 'Diego', 'Sofia', 'Aidan', 'Zoe', 'Omar', 'Nina']
const LAST = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Martinez', 'Lopez',
  'Wilson', 'Anderson', 'Taylor', 'Thomas', 'Moore', 'Jackson', 'Martin', 'Lee', 'Thompson', 'White', 'Harris', 'Clark',
  'Lewis', 'Robinson', 'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Green', 'Baker', 'Adams', 'Nelson',
  'Hill', 'Campbell', 'Mitchell', 'Roberts', 'Carter', 'Phillips', 'Evans', 'Turner', 'Torres', 'Parker', 'Collins',
  'Edwards', 'Stewart', 'Morris', 'Murphy', "O'Brien", 'Schmidt', 'Muller', 'Dubois', 'Tanaka', 'Sato', 'Patel',
  'Sharma', 'Rossi', 'Novak', 'Silva']
const DOMAINS = ['example.com', 'example.net', 'example.org']

// ---------------------------------------------------------------------------
// Departments (7 and 8 intentionally have no employees)
// ---------------------------------------------------------------------------
const departments = [
  [1, 'Executive'], [2, 'Sales'], [3, 'Marketing'], [4, 'Customer Support'],
  [5, 'Operations'], [6, 'Finance'], [7, 'Research & Development'], [8, 'Legal'],
]

// ---------------------------------------------------------------------------
// Employees: 4-level hierarchy. 8-15 are sales reps. 24 is a contractor with
// no department. 15 was hired in December 2024 and has no orders yet.
// [id, first, last, manager, dept, hire_date, salary]
// ---------------------------------------------------------------------------
const employees = [
  [1, 'Eleanor', 'Vance', null, 1, '2015-03-02', 215000],
  [2, 'Marcus', 'Reid', 1, 2, '2016-06-13', 168000],
  [3, 'Priya', 'Nair', 1, 3, '2017-01-09', 142000],
  [4, 'Tomas', 'Berg', 1, 5, '2016-09-19', 139000],
  [5, 'Grace', 'Okafor', 1, 6, '2018-02-05', 131000],
  [6, 'Daniel', 'Hughes', 2, 2, '2018-04-16', 98000],
  [7, 'Sofia', 'Marin', 2, 2, '2019-01-21', 96500],
  [8, 'Liam', 'Carter', 6, 2, '2020-03-02', 64000],
  [9, 'Aisha', 'Khan', 6, 2, '2020-07-13', 66500],
  [10, 'Noah', 'Fischer', 6, 2, '2021-02-01', 61000],
  [11, 'Emma', 'Laurent', 6, 2, '2021-09-06', 59500],
  [12, 'Kenji', 'Mori', 7, 2, '2019-11-04', 67500],
  [13, 'Olivia', 'Brennan', 7, 2, '2020-10-12', 63000],
  [14, 'Lucas', 'Silva', 7, 2, '2022-05-23', 57000],
  [15, 'Hannah', 'Weiss', 7, 2, '2024-12-02', 55000],
  [16, 'Rachel', 'Adams', 4, 4, '2019-05-06', 72000],
  [17, 'Ben', 'Torres', 16, 4, '2021-08-16', 48000],
  [18, 'Chloe', 'Nguyen', 16, 4, '2022-11-07', 46500],
  [19, 'Oscar', 'Lindqvist', 3, 3, '2020-02-17', 71000],
  [20, 'Mia', 'Rossi', 3, 3, '2023-03-13', 62000],
  [21, 'Victor', 'Hale', 5, 6, '2019-07-22', 76000],
  [22, 'Julia', 'Novak', 4, 5, '2021-04-12', 58500],
  [23, 'Samuel', 'Price', 1, 1, '2018-10-01', 69000],
  [24, 'Arjun', 'Mehta', 4, null, '2023-06-05', 81000],
]
const ACTIVE_REPS = [8, 9, 10, 11, 12, 13, 14] // 15 has no orders
const REP_WEIGHTS = [16, 14, 12, 9, 15, 11, 6]

// ---------------------------------------------------------------------------
// Categories (12 = Gift Cards has no products)
// ---------------------------------------------------------------------------
const categories = [
  [1, 'Laptops'], [2, 'Smartphones'], [3, 'Tablets'], [4, 'Audio'], [5, 'Monitors'], [6, 'Accessories'],
  [7, 'Networking'], [8, 'Storage'], [9, 'Smart Home'], [10, 'Gaming'], [11, 'Office Supplies'], [12, 'Gift Cards'],
]

// [category_id, popularity, [product name, list price in dollars]]
const CATALOGUE = [
  [1, 0.7, [['Nimbus Air 13', 999.99], ['Nimbus Air 15', 1199.99], ['Nimbus Pro 14', 1599.99], ['Vertex Workbook 14', 749.99],
    ['Vertex Workbook 16', 899.99], ['Kestrel Ultra 13', 1349.99], ['Kestrel Studio 16', 2199.99],
    ['Orbit Chromebook 11', 299.99], ['Helix Gaming Laptop 17', 1899.99]]],
  [2, 0.9, [['Aurora Phone S', 899.99], ['Aurora Phone S Max', 1099.99], ['Aurora Phone Lite', 499.99], ['Lumen X1', 699.99],
    ['Lumen X1 Pro', 949.99], ['Lumen A5', 279.99], ['Orbit One', 599.99], ['Orbit One Mini', 449.99], ['Helix Fold', 1599.99]]],
  [3, 0.6, [['Aurora Tab 10', 399.99], ['Aurora Tab 12 Pro', 999.99], ['Lumen Pad 8', 199.99], ['Lumen Pad 11', 349.99],
    ['Orbit Kids Tablet', 129.99], ['Quill Note Tablet', 429.99], ['Vertex Slate 13', 849.99], ['Kestrel Tab Mini', 249.99]]],
  [4, 1.2, [['Nimbus Buds', 79.99], ['Nimbus Buds Pro', 179.99], ['Lumen Over-Ear Headphones', 199.99],
    ['Lumen Studio Monitors', 329.99], ['Orbit Bluetooth Speaker', 59.99], ['Orbit Party Speaker', 249.99],
    ['Helix Gaming Headset', 99.99], ['Quill USB Microphone', 89.99], ['Kestrel Soundbar', 299.99],
    ['Vertex Noise-Cancelling Headphones', 279.99]]],
  [5, 0.7, [['Vertex 24in FHD Monitor', 149.99], ['Vertex 27in QHD Monitor', 279.99], ['Vertex 32in 4K Monitor', 449.99],
    ['Helix 27in 165Hz Gaming Monitor', 379.99], ['Kestrel 34in Ultrawide Monitor', 599.99],
    ['Lumen 22in Office Monitor', 119.99], ['Orbit Portable 15in Monitor', 189.99], ['Aurora 27in Studio Display', 1299.99]]],
  [6, 1.6, [['USB-C Charger 65W', 39.99], ['USB-C Cable 2m', 14.99], ['Laptop Sleeve 14in', 29.99], ['Phone Case Clear', 19.99],
    ['Screen Protector Pack', 12.99], ['Wireless Mouse', 24.99], ['Ergonomic Keyboard', 69.99], ['Laptop Stand', 44.99],
    ['USB-C Hub 7-in-1', 49.99], ['Power Bank 20000mAh', 39.99]]],
  [7, 0.8, [['Orbit Wi-Fi 6 Router', 129.99], ['Orbit Mesh System 3-Pack', 299.99], ['Kestrel Network Switch 8-Port', 39.99],
    ['Kestrel Wi-Fi Extender', 49.99], ['Vertex Ethernet Cable 5m', 9.99], ['Helix Gaming Router', 249.99],
    ['Lumen USB Wi-Fi Adapter', 24.99], ['Nimbus Powerline Kit', 89.99]]],
  [8, 1.0, [['Vertex 1TB Portable SSD', 109.99], ['Vertex 2TB Portable SSD', 179.99], ['Kestrel 4TB External HDD', 119.99],
    ['Kestrel 8TB Desktop HDD', 199.99], ['Lumen 128GB USB Drive', 19.99], ['Lumen 256GB microSD Card', 34.99],
    ['Nimbus NAS 2-Bay', 329.99], ['Helix 1TB NVMe SSD', 89.99], ['Orbit 64GB USB Drive', 9.99]]],
  [9, 0.9, [['Aurora Smart Speaker', 99.99], ['Aurora Smart Display', 149.99], ['Orbit Smart Plug 2-Pack', 24.99],
    ['Orbit Smart Bulb 4-Pack', 39.99], ['Lumen Video Doorbell', 129.99], ['Lumen Indoor Camera', 49.99],
    ['Kestrel Smart Thermostat', 199.99], ['Nimbus Robot Vacuum', 399.99], ['Quill Smart Lock', 229.99]]],
  [10, 0.9, [['Helix Game Controller', 69.99], ['Helix Racing Wheel', 299.99], ['Helix Mechanical Keyboard', 129.99],
    ['Helix Gaming Mouse', 59.99], ['Helix Gaming Chair', 349.99], ['Orbit Handheld Console', 449.99],
    ['Vertex VR Headset', 499.99], ['Kestrel Capture Card', 179.99], ['Nimbus Gaming Mouse Pad', 19.99]]],
  [11, 1.1, [['Quill Printer Paper 500 Sheets', 7.99], ['Quill Gel Pens 12-Pack', 11.99], ['Quill Notebook A5', 5.99],
    ['Quill Desk Organizer', 24.99], ['Quill Whiteboard Markers 8-Pack', 9.99], ['Quill Laser Printer', 249.99],
    ['Quill Ink Cartridge Black', 39.99], ['Quill Label Maker', 49.99], ['Quill Paper Shredder', 119.99]]],
  [null, 0.4, [['Refurbished Phone Bundle', 189.99], ['Mystery Tech Box', 49.99]]],
]

const products = [] // { id, name, category, price, stock, discontinued, pop }
for (const [cat, pop, list] of CATALOGUE) {
  for (const [name, dollars] of list) {
    products.push({
      id: products.length + 1,
      name,
      category: cat,
      price: Math.round(dollars * 100), // cents
      stock: chance(0.06) ? 0 : int(3, 480),
      discontinued: false,
      pop: pop * (0.35 + rng() * 1.6),
    })
  }
}
if (products.length !== 100) throw new Error('expected 100 products, got ' + products.length)
// Discontinued products
for (const id of [9, 17, 30, 44, 58, 71, 86, 99]) products[id - 1].discontinued = true
// Products that have never been ordered (two are discontinued, one is uncategorised)
const NEVER_ORDERED = new Set([7, 25, 33, 52, 66, 79, 86, 100])
// Prices were about 5% lower in 2023 for some products
const PRICE_CHANGED = new Set(products.filter(() => chance(0.3)).map((p) => p.id))

// ---------------------------------------------------------------------------
// Customers (350). 40 of them never place an order.
// ---------------------------------------------------------------------------
const customers = []
const usedEmails = new Set()
const signupStart = toDay('2022-01-03')
const signupEnd = toDay('2024-10-31')
for (let id = 1; id <= 350; id++) {
  const first = pick(FIRST)
  const last = pick(LAST)
  const [country, cities] = weighted(GEO, GEO.map((g) => g[2]))
  const city = chance(0.05) ? null : pick(cities)
  const segment = chance(0.06) ? null : weighted(['Consumer', 'Corporate', 'Small Business'], [62, 20, 18])
  const local = `${first}.${last}`.toLowerCase().replace(/'/g, '')
  let email = `${local}@${pick(DOMAINS)}`
  let n = 2
  while (usedEmails.has(email)) email = `${local}${n++}@${pick(DOMAINS)}`
  usedEmails.add(email)
  customers.push({
    id, first, last, email, city, country, cities, segment,
    signup: int(signupStart, signupEnd),
    weight: 0.25 + rng() * rng() * 6,
  })
}
const noOrderIds = new Set(shuffle(customers.map((c) => c.id)).slice(0, 40))
const buyers = customers.filter((c) => !noOrderIds.has(c.id))

// ---------------------------------------------------------------------------
// Orders (900): every buyer gets at least one, the rest are weighted.
// ---------------------------------------------------------------------------
const ORDER_START = toDay('2023-01-01')
const ORDER_END = toDay('2024-12-31')
const orderOwners = buyers.map((c) => c)
while (orderOwners.length < 900) orderOwners.push(weighted(buyers, buyers.map((c) => c.weight)))

let orders = orderOwners.map((c) => {
  const start = Math.max(c.signup, ORDER_START)
  const day = int(start, ORDER_END)
  const usesRep = c.segment === 'Corporate' ? chance(0.85) : chance(0.55)
  let shippingCountry = c.country
  let shippingCity = c.city ?? (chance(0.5) ? null : pick(c.cities))
  if (chance(0.03)) {
    const [gCountry, gCities] = pick(GEO.filter((g) => g[0] !== c.country))
    shippingCountry = gCountry
    shippingCity = pick(gCities)
  } else if (c.city && chance(0.1)) {
    shippingCity = pick(c.cities)
  }
  return {
    customer: c,
    day,
    rep: usesRep ? weighted(ACTIVE_REPS, REP_WEIGHTS) : null,
    shippingCity,
    shippingCountry,
  }
})
orders.sort((a, b) => a.day - b.day || a.customer.id - b.customer.id)
orders = orders.map((o, i) => ({ ...o, id: i + 1 }))

// Status depends on how recent the order is.
const DEC_15 = toDay('2024-12-15')
const DEC_01 = toDay('2024-12-01')
for (const o of orders) {
  if (o.day >= DEC_15) o.status = weighted(['pending', 'processing', 'shipped'], [5, 4, 3])
  else if (o.day >= DEC_01) o.status = weighted(['processing', 'shipped', 'delivered', 'cancelled'], [2, 4, 6, 1])
  else o.status = weighted(['delivered', 'cancelled', 'shipped'], [90, 9, 1])
}

// ---------------------------------------------------------------------------
// Order items (2,200): 1-5 distinct products per order.
// ---------------------------------------------------------------------------
const itemCounts = orders.map(() => 1)
let extra = 2200 - 900
while (extra > 0) {
  const i = Math.floor(rng() * orders.length)
  if (itemCounts[i] < 5) {
    itemCounts[i]++
    extra--
  }
}
const orderable = products.filter((p) => !NEVER_ORDERED.has(p.id))
const items = []
orders.forEach((o, idx) => {
  const chosen = new Set()
  while (chosen.size < itemCounts[idx]) chosen.add(weighted(orderable, orderable.map((p) => p.pop)))
  o.items = []
  for (const p of chosen) {
    const isOffice = p.category === 11 || p.category === 6
    const quantity = isOffice ? weighted([1, 2, 3, 4, 5, 10], [40, 25, 12, 8, 8, 7]) : weighted([1, 2, 3, 4], [72, 18, 6, 4])
    const priceCents = o.day < toDay('2024-01-01') && PRICE_CHANGED.has(p.id) ? Math.round(p.price * 0.95) : p.price
    const corp = o.customer.segment === 'Corporate'
    const discount = chance(corp ? 0.45 : 0.18) ? weighted([5, 10, 15, 20], [35, 35, 18, 12]) : 0
    const item = { order: o, product: p, quantity, price: priceCents, discount }
    o.items.push(item)
    items.push(item)
  }
})
items.forEach((it, i) => (it.id = i + 1))

// Exact order total in cents, rounded half-up like ROUND(numeric, 2).
function orderTotalCents(o) {
  let hundredths = 0 // units of 1/100 cent
  for (const it of o.items) hundredths += it.price * it.quantity * (100 - it.discount)
  return Math.floor((hundredths + 50) / 100)
}

// ---------------------------------------------------------------------------
// Payments (850): 50 orders have no payment row.
// ---------------------------------------------------------------------------
const pending = orders.filter((o) => o.status === 'pending')
const cancelled = orders.filter((o) => o.status === 'cancelled')
const unpaid = new Set(pending.map((o) => o.id))
for (const o of shuffle(cancelled)) {
  if (unpaid.size >= 50) break
  unpaid.add(o.id)
}
if (unpaid.size !== 50) throw new Error('could not select 50 unpaid orders: ' + unpaid.size)

const payments = []
for (const o of orders) {
  if (unpaid.has(o.id)) continue
  let status = 'completed'
  if (o.status === 'cancelled') status = chance(0.45) ? 'failed' : 'refunded'
  else if (o.status === 'processing') status = chance(0.5) ? 'pending' : 'completed'
  const corp = o.customer.segment === 'Corporate'
  const method = weighted(['credit_card', 'paypal', 'bank_transfer', 'gift_card'], corp ? [45, 10, 40, 5] : [55, 27, 9, 9])
  const day = Math.min(ORDER_END, o.day + (status === 'completed' ? weighted([0, 1, 2, 3], [50, 30, 12, 8]) : int(0, 1)))
  payments.push({ id: payments.length + 1, order: o, day, amount: orderTotalCents(o), method, status })
}

// ---------------------------------------------------------------------------
// Returns (120): items from delivered orders placed before 2024-11-15.
// ---------------------------------------------------------------------------
const RETURN_CUTOFF = toDay('2024-11-15')
const returnable = items.filter((it) => it.order.status === 'delivered' && it.order.day < RETURN_CUTOFF)
const REASONS = ['Damaged in transit', 'Defective', 'Wrong item sent', 'No longer needed', 'Did not match description',
  'Better price elsewhere']
const returns = shuffle(returnable)
  .slice(0, 120)
  .map((it) => ({
    item: it,
    day: it.order.day + int(4, 30),
    reason: chance(0.15) ? null : weighted(REASONS, [16, 20, 9, 22, 12, 6]),
    quantity: it.quantity === 1 ? 1 : int(1, it.quantity),
  }))
  .sort((a, b) => a.day - b.day || a.item.id - b.item.id)
returns.forEach((r, i) => (r.id = i + 1))

// ---------------------------------------------------------------------------
// SQL output
// ---------------------------------------------------------------------------
const q = (v) => {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'
  if (typeof v === 'number') return String(v)
  return `'${String(v).replace(/'/g, "''")}'`
}
const money = (cents) => (cents / 100).toFixed(2)

function insert(table, columns, rows) {
  const out = []
  for (let i = 0; i < rows.length; i += 150) {
    const chunk = rows.slice(i, i + 150).map((r) => `  (${r.join(', ')})`)
    out.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES\n${chunk.join(',\n')};`)
  }
  return out.join('\n\n')
}

const sql = []
sql.push(`-- =====================================================================
-- QueryLab practice database: seed data for querylab_db
-- GENERATED FILE - do not edit by hand. Regenerate with: npm run seed
-- Generator: scripts/generate-seed.mjs (seed ${SEED}, deterministic)
-- Rows: customers 350, departments 8, employees 24, categories 12,
--       products 100, orders 900, order_items 2200, payments 850, returns 120
-- =====================================================================
`)
sql.push(insert('departments', ['department_id', 'department_name'], departments.map(([id, n]) => [id, q(n)])))
sql.push(insert('employees', ['employee_id', 'first_name', 'last_name', 'manager_id', 'department_id', 'hire_date', 'salary'],
  employees.map(([id, f, l, m, d, h, s]) => [id, q(f), q(l), q(m), q(d), q(h), s.toFixed(2)])))
sql.push(insert('categories', ['category_id', 'category_name'], categories.map(([id, n]) => [id, q(n)])))
sql.push(insert('products', ['product_id', 'product_name', 'category_id', 'unit_price', 'stock_quantity', 'discontinued'],
  products.map((p) => [p.id, q(p.name), q(p.category), money(p.price), p.stock, q(p.discontinued)])))
sql.push(insert('customers', ['customer_id', 'first_name', 'last_name', 'email', 'city', 'country', 'signup_date', 'customer_segment'],
  customers.map((c) => [c.id, q(c.first), q(c.last), q(c.email), q(c.city), q(c.country), q(fromDay(c.signup)), q(c.segment)])))
sql.push(insert('orders', ['order_id', 'customer_id', 'sales_rep_id', 'order_date', 'order_status', 'shipping_city', 'shipping_country'],
  orders.map((o) => [o.id, o.customer.id, q(o.rep), q(fromDay(o.day)), q(o.status), q(o.shippingCity), q(o.shippingCountry)])))
sql.push(insert('order_items', ['order_item_id', 'order_id', 'product_id', 'quantity', 'unit_price', 'discount_percentage'],
  items.map((it) => [it.id, it.order.id, it.product.id, it.quantity, money(it.price), it.discount.toFixed(2)])))
sql.push(insert('payments', ['payment_id', 'order_id', 'payment_date', 'amount', 'payment_method', 'payment_status'],
  payments.map((p) => [p.id, p.order.id, q(fromDay(p.day)), money(p.amount), q(p.method), q(p.status)])))
sql.push(insert('returns', ['return_id', 'order_item_id', 'return_date', 'return_reason', 'quantity'],
  returns.map((r) => [r.id, r.item.id, q(fromDay(r.day)), q(r.reason), r.quantity])))

writeFileSync(OUT, sql.join('\n\n') + '\n', 'utf8')
console.log(`Wrote ${OUT}`)
console.log(`customers=${customers.length} employees=${employees.length} departments=${departments.length} ` +
  `categories=${categories.length} products=${products.length} orders=${orders.length} order_items=${items.length} ` +
  `payments=${payments.length} returns=${returns.length}`)
