# querylab_db — practice database

`querylab_db` is a small e-commerce database built for learning intermediate SQL:
joins, set operations, subqueries and aggregation. It runs on PostgreSQL (in the
browser through [PGlite](https://pglite.dev/docs/about), PostgreSQL 18.7) and also
loads into any regular PostgreSQL server.

| File | Purpose |
| --- | --- |
| `schema.sql` | Creates the nine tables with primary keys, foreign keys, UNIQUE, NOT NULL and CHECK constraints. Drops existing tables first. |
| `seed.sql` | Inserts the dataset. **Generated** by `scripts/generate-seed.mjs` with a fixed seed, so every run produces the same rows. |

## Setup

In QueryLab nothing is needed: the database is created automatically on the first visit,
and **Settings → Restore original data** rebuilds it.

With a regular PostgreSQL server:

```bash
createdb querylab_db
psql -d querylab_db -f database/schema.sql
psql -d querylab_db -f database/seed.sql
```

To regenerate `seed.sql` after changing the generator:

```bash
npm run seed
```

To run ad-hoc SQL against a fresh copy in Node (developer helper):

```bash
npm run sql -- "SELECT * FROM departments"
```

## Entity relationship diagram

```
customers 1 ──< orders >── 0..1 employees (sales_rep_id)
                  │  1
                  ├──< order_items >── 1 products >── 0..1 categories
                  │        │ 1
                  │        └──< returns
                  └── 0..1 payments            (payments.order_id is UNIQUE)

employees >── 0..1 employees (manager_id, self-reference)
employees >── 0..1 departments
```

`1 ──<` reads “one … has many …”. The interactive version is in the app under
**Database Explorer → ER diagram**.

## Tables

### customers (350 rows)
One row per customer.

| Column | Type | Notes |
| --- | --- | --- |
| customer_id | INTEGER | Primary key |
| first_name, last_name | VARCHAR(50) | NOT NULL. Six customers are called O'Brien (apostrophe). |
| email | VARCHAR(120) | NOT NULL, UNIQUE |
| city | VARCHAR(60) | NULL for 17 customers |
| country | VARCHAR(60) | NOT NULL, 11 countries |
| signup_date | DATE | 2022-01-03 … 2024-10-31 |
| customer_segment | VARCHAR(20) | Consumer / Corporate / Small Business, NULL for 23 customers (CHECK) |

### departments (8 rows)
`department_id` PK, `department_name` UNIQUE. **Research & Development** and **Legal** have no employees.

### employees (24 rows)
| Column | Type | Notes |
| --- | --- | --- |
| employee_id | INTEGER | Primary key |
| first_name, last_name | VARCHAR(50) | NOT NULL |
| manager_id | INTEGER | FK → employees.employee_id. NULL for the CEO. |
| department_id | INTEGER | FK → departments. NULL for one contractor (Arjun Mehta). |
| hire_date | DATE | NOT NULL |
| salary | NUMERIC(10,2) | NOT NULL, > 0 |

The hierarchy has four levels (CEO → directors → managers → staff). Employees 8–15
are sales reps; rep 15 (Hannah Weiss) joined on 2024-12-02 and has no orders.

### categories (12 rows)
`category_id` PK, `category_name` UNIQUE. **Gift Cards** has no products.

### products (100 rows)
| Column | Type | Notes |
| --- | --- | --- |
| product_id | INTEGER | Primary key |
| product_name | VARCHAR(100) | UNIQUE. The first word is usually the brand. |
| category_id | INTEGER | FK → categories. NULL for 2 products. |
| unit_price | NUMERIC(10,2) | Current list price |
| stock_quantity | INTEGER | ≥ 0 |
| discontinued | BOOLEAN | 8 products are discontinued |

8 products have never been ordered.

### orders (900 rows)
| Column | Type | Notes |
| --- | --- | --- |
| order_id | INTEGER | Primary key, increases with the order date |
| customer_id | INTEGER | FK → customers, NOT NULL |
| sales_rep_id | INTEGER | FK → employees. NULL for 367 self-service web orders. |
| order_date | DATE | 2023-01-01 … 2024-12-31, never before the customer’s signup |
| order_status | VARCHAR(20) | pending / processing / shipped / delivered / cancelled (CHECK) |
| shipping_city | VARCHAR(60) | Can be NULL |
| shipping_country | VARCHAR(60) | NOT NULL; differs from the customer’s country for a few gift orders |

### order_items (2,200 rows)
| Column | Type | Notes |
| --- | --- | --- |
| order_item_id | INTEGER | Primary key |
| order_id | INTEGER | FK → orders |
| product_id | INTEGER | FK → products |
| quantity | INTEGER | > 0 |
| unit_price | NUMERIC(10,2) | Price charged on the order (about 5% lower in 2023 for some products) |
| discount_percentage | NUMERIC(5,2) | 0–100 |

`UNIQUE (order_id, product_id)`. Each order has 1–5 lines.
Line total = `quantity * unit_price * (1 - discount_percentage / 100)`.

### payments (850 rows)
| Column | Type | Notes |
| --- | --- | --- |
| payment_id | INTEGER | Primary key |
| order_id | INTEGER | FK → orders, **UNIQUE** (one-to-one) |
| payment_date | DATE | Never before the order date |
| amount | NUMERIC(10,2) | Equals the order total rounded to cents |
| payment_method | VARCHAR(20) | credit_card / paypal / bank_transfer / gift_card |
| payment_status | VARCHAR(20) | completed / pending / failed / refunded |

50 orders (all pending orders and some cancelled ones) have no payment row.

### returns (120 rows)
`return_id` PK, `order_item_id` FK → order_items, `return_date` (after the order),
`return_reason` (NULL for some), `quantity` (never more than bought).
Only delivered orders placed before 2024-11-15 have returns.

## Foreign keys

| Constraint column | References | Relationship |
| --- | --- | --- |
| orders.customer_id | customers.customer_id | many-to-one |
| orders.sales_rep_id | employees.employee_id | many-to-one, optional |
| order_items.order_id | orders.order_id | many-to-one |
| order_items.product_id | products.product_id | many-to-one |
| products.category_id | categories.category_id | many-to-one, optional |
| payments.order_id | orders.order_id | one-to-one (UNIQUE), optional |
| returns.order_item_id | order_items.order_item_id | many-to-one |
| employees.manager_id | employees.employee_id | self-reference, optional |
| employees.department_id | departments.department_id | many-to-one, optional |

Foreign-key columns are deliberately **not indexed** so the Indexes lesson can show the difference.

## Built-in teaching cases

All of these are asserted by `tests/seed.test.ts`:

- 40 customers without orders; 8 products never ordered; 1 category without products
- 2 departments without employees; 1 employee without a department
- a 4-level management hierarchy and many employees without subordinates
- 50 orders without a payment, plus pending, failed and refunded payments
- NULLs in `customers.city`, `customers.customer_segment`, `orders.sales_rep_id`,
  `orders.shipping_city`, `products.category_id`, `returns.return_reason`
- multi-item orders; payment amounts that match order totals exactly
