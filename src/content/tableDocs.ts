/** Plain-English documentation for querylab_db. Types and keys are read live from PostgreSQL. */

export interface TableDoc {
  name: string
  description: string
  /** Grain: what one row represents. */
  grain: string
  columns: Record<string, string>
  notes?: string[]
}

export const TABLE_DOCS: TableDoc[] = [
  {
    name: 'customers',
    description: 'People and companies who have an account with the store.',
    grain: 'One row per customer.',
    columns: {
      customer_id: 'Unique customer number (primary key).',
      first_name: 'First name.',
      last_name: "Last name. One family name contains an apostrophe (O'Brien).",
      email: 'Email address. Unique for every customer.',
      city: 'Home city. NULL when the customer did not give a city.',
      country: 'Home country.',
      signup_date: 'Date the account was created.',
      customer_segment: "Consumer, Corporate or Small Business. NULL when the segment is unknown.",
    },
    notes: ['40 customers have never placed an order.', 'Some customers have NULL city or NULL customer_segment.'],
  },
  {
    name: 'departments',
    description: 'Company departments.',
    grain: 'One row per department.',
    columns: {
      department_id: 'Unique department number (primary key).',
      department_name: 'Department name (unique).',
    },
    notes: ['Research & Development and Legal have no employees yet.'],
  },
  {
    name: 'employees',
    description: 'Staff members. Sales reps (in the Sales department) handle orders.',
    grain: 'One row per employee.',
    columns: {
      employee_id: 'Unique employee number (primary key).',
      first_name: 'First name.',
      last_name: 'Last name.',
      manager_id: 'employee_id of this person’s manager (self-reference). NULL for the CEO.',
      department_id: 'Department the employee works in. NULL for one contractor.',
      hire_date: 'First working day.',
      salary: 'Yearly salary.',
    },
    notes: [
      'The hierarchy has 4 levels: CEO → directors → managers → staff.',
      'Sales rep Hannah Weiss (15) joined in December 2024 and has no orders yet.',
    ],
  },
  {
    name: 'categories',
    description: 'Product categories.',
    grain: 'One row per category.',
    columns: {
      category_id: 'Unique category number (primary key).',
      category_name: 'Category name (unique).',
    },
    notes: ['Gift Cards has no products.'],
  },
  {
    name: 'products',
    description: 'The product catalogue.',
    grain: 'One row per product.',
    columns: {
      product_id: 'Unique product number (primary key).',
      product_name: 'Product name (unique).',
      category_id: 'Category of the product. NULL for two uncategorised products.',
      unit_price: 'Current list price.',
      stock_quantity: 'Units in the warehouse right now.',
      discontinued: 'TRUE when the product is no longer sold.',
    },
    notes: ['8 products have never been ordered.', 'Prices of some products were about 5% lower in 2023.'],
  },
  {
    name: 'orders',
    description: 'Customer orders (the order header).',
    grain: 'One row per order.',
    columns: {
      order_id: 'Unique order number (primary key). Order ids increase with the order date.',
      customer_id: 'The customer who placed the order.',
      sales_rep_id: 'The employee who handled the order. NULL for self-service web orders.',
      order_date: 'Date the order was placed (2023-01-01 to 2024-12-31).',
      order_status: 'pending, processing, shipped, delivered or cancelled.',
      shipping_city: 'Delivery city. Can be NULL.',
      shipping_country: 'Delivery country. Usually, but not always, the customer’s country.',
    },
  },
  {
    name: 'order_items',
    description: 'The lines of each order: which products were bought, how many and at what price.',
    grain: 'One row per product per order.',
    columns: {
      order_item_id: 'Unique line number (primary key).',
      order_id: 'The order this line belongs to.',
      product_id: 'The product bought.',
      quantity: 'Number of units.',
      unit_price: 'Price per unit at the time of the order (can differ from products.unit_price).',
      discount_percentage: 'Discount on this line, from 0 to 100. Line total = quantity × unit_price × (1 − discount_percentage / 100).',
    },
    notes: ['An order has 1 to 5 lines. A product appears at most once per order.'],
  },
  {
    name: 'payments',
    description: 'Payments for orders. An order has at most one payment (one-to-one).',
    grain: 'One row per paid (or attempted) order.',
    columns: {
      payment_id: 'Unique payment number (primary key).',
      order_id: 'The order paid for. Unique: one payment per order at most.',
      payment_date: 'Date of the payment.',
      amount: 'Amount charged. Equals the order total (sum of its line totals, rounded to cents).',
      payment_method: 'credit_card, paypal, bank_transfer or gift_card.',
      payment_status: 'completed, pending, failed or refunded.',
    },
    notes: ['50 orders have no payment row at all.'],
  },
  {
    name: 'returns',
    description: 'Items that customers sent back after delivery.',
    grain: 'One row per returned order line.',
    columns: {
      return_id: 'Unique return number (primary key).',
      order_item_id: 'The order line that was returned.',
      return_date: 'Date the return was received.',
      return_reason: 'Reason given by the customer. NULL when no reason was given.',
      quantity: 'Units returned (never more than the units bought).',
    },
  },
]

export const TABLE_DOC_BY_NAME = Object.fromEntries(TABLE_DOCS.map((t) => [t.name, t])) as Record<string, TableDoc>

/** Static column lists, used for editor autocomplete before the live schema has loaded. */
export const STATIC_SCHEMA: Record<string, string[]> = Object.fromEntries(
  TABLE_DOCS.map((t) => [t.name, Object.keys(t.columns)]),
)

/** One-line relationship descriptions for learners. */
export const RELATIONSHIP_NOTES = [
  { from: 'orders.customer_id', to: 'customers.customer_id', kind: 'many-to-one', text: 'A customer can place many orders; each order belongs to one customer.' },
  { from: 'orders.sales_rep_id', to: 'employees.employee_id', kind: 'many-to-one (optional)', text: 'A sales rep can handle many orders; web orders have no rep (NULL).' },
  { from: 'order_items.order_id', to: 'orders.order_id', kind: 'many-to-one', text: 'An order has one or more lines.' },
  { from: 'order_items.product_id', to: 'products.product_id', kind: 'many-to-one', text: 'A product can appear in many order lines.' },
  { from: 'products.category_id', to: 'categories.category_id', kind: 'many-to-one (optional)', text: 'A category has many products; two products have no category.' },
  { from: 'payments.order_id', to: 'orders.order_id', kind: 'one-to-one (optional)', text: 'An order has at most one payment (order_id is UNIQUE in payments).' },
  { from: 'returns.order_item_id', to: 'order_items.order_item_id', kind: 'many-to-one', text: 'A returned order line is recorded in returns.' },
  { from: 'employees.manager_id', to: 'employees.employee_id', kind: 'self-reference', text: 'Each employee (except the CEO) reports to another employee.' },
  { from: 'employees.department_id', to: 'departments.department_id', kind: 'many-to-one (optional)', text: 'A department has many employees; one contractor has none.' },
]
