-- =====================================================================
-- QueryLab practice database: querylab_db
-- An e-commerce business: customers place orders that contain products,
-- orders are paid for, some items are returned, and employees (some of
-- them sales reps) work in departments under a manager hierarchy.
--
-- Target engine: PostgreSQL (runs in the browser through PGlite).
-- Load order: schema.sql, then seed.sql.
-- =====================================================================

DROP TABLE IF EXISTS returns CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS customers CASCADE;

-- ---------------------------------------------------------------------
-- customers: people and companies who buy from the store.
-- city and customer_segment are optional (NULL = unknown).
-- ---------------------------------------------------------------------
CREATE TABLE customers (
    customer_id       INTEGER       PRIMARY KEY,
    first_name        VARCHAR(50)   NOT NULL,
    last_name         VARCHAR(50)   NOT NULL,
    email             VARCHAR(120)  NOT NULL UNIQUE,
    city              VARCHAR(60),
    country           VARCHAR(60)   NOT NULL,
    signup_date       DATE          NOT NULL,
    customer_segment  VARCHAR(20)
        CHECK (customer_segment IN ('Consumer', 'Corporate', 'Small Business'))
);

-- ---------------------------------------------------------------------
-- departments: company departments. Some have no employees.
-- ---------------------------------------------------------------------
CREATE TABLE departments (
    department_id    INTEGER      PRIMARY KEY,
    department_name  VARCHAR(60)  NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- employees: staff. manager_id points to another employee (self reference).
-- The CEO has no manager (NULL). One contractor has no department (NULL).
-- ---------------------------------------------------------------------
CREATE TABLE employees (
    employee_id    INTEGER        PRIMARY KEY,
    first_name     VARCHAR(50)    NOT NULL,
    last_name      VARCHAR(50)    NOT NULL,
    manager_id     INTEGER        REFERENCES employees (employee_id),
    department_id  INTEGER        REFERENCES departments (department_id),
    hire_date      DATE           NOT NULL,
    salary         NUMERIC(10, 2) NOT NULL CHECK (salary > 0)
);

-- ---------------------------------------------------------------------
-- categories: product categories. One category has no products yet.
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    category_id    INTEGER      PRIMARY KEY,
    category_name  VARCHAR(60)  NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- products: the catalogue. category_id is NULL for uncategorised items.
-- ---------------------------------------------------------------------
CREATE TABLE products (
    product_id      INTEGER        PRIMARY KEY,
    product_name    VARCHAR(100)   NOT NULL UNIQUE,
    category_id     INTEGER        REFERENCES categories (category_id),
    unit_price      NUMERIC(10, 2) NOT NULL CHECK (unit_price > 0),
    stock_quantity  INTEGER        NOT NULL CHECK (stock_quantity >= 0),
    discontinued    BOOLEAN        NOT NULL DEFAULT FALSE
);

-- ---------------------------------------------------------------------
-- orders: one row per order. sales_rep_id is NULL for self-service web
-- orders that no sales rep handled.
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    order_id          INTEGER      PRIMARY KEY,
    customer_id       INTEGER      NOT NULL REFERENCES customers (customer_id),
    sales_rep_id      INTEGER      REFERENCES employees (employee_id),
    order_date        DATE         NOT NULL,
    order_status      VARCHAR(20)  NOT NULL
        CHECK (order_status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
    shipping_city     VARCHAR(60),
    shipping_country  VARCHAR(60)  NOT NULL
);

-- ---------------------------------------------------------------------
-- order_items: the lines of an order (one-to-many with orders).
-- unit_price is the price charged at the time of the order, which can be
-- different from the current products.unit_price.
-- ---------------------------------------------------------------------
CREATE TABLE order_items (
    order_item_id        INTEGER        PRIMARY KEY,
    order_id             INTEGER        NOT NULL REFERENCES orders (order_id),
    product_id           INTEGER        NOT NULL REFERENCES products (product_id),
    quantity             INTEGER        NOT NULL CHECK (quantity > 0),
    unit_price           NUMERIC(10, 2) NOT NULL CHECK (unit_price > 0),
    discount_percentage  NUMERIC(5, 2)  NOT NULL DEFAULT 0
        CHECK (discount_percentage BETWEEN 0 AND 100),
    UNIQUE (order_id, product_id)
);

-- ---------------------------------------------------------------------
-- payments: at most one payment per order (one-to-one with orders).
-- Some orders have no payment row at all.
-- ---------------------------------------------------------------------
CREATE TABLE payments (
    payment_id      INTEGER        PRIMARY KEY,
    order_id        INTEGER        NOT NULL UNIQUE REFERENCES orders (order_id),
    payment_date    DATE           NOT NULL,
    amount          NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    payment_method  VARCHAR(20)    NOT NULL
        CHECK (payment_method IN ('credit_card', 'paypal', 'bank_transfer', 'gift_card')),
    payment_status  VARCHAR(20)    NOT NULL
        CHECK (payment_status IN ('completed', 'pending', 'failed', 'refunded'))
);

-- ---------------------------------------------------------------------
-- returns: items sent back by customers. return_reason can be NULL
-- when the customer did not give a reason.
-- ---------------------------------------------------------------------
CREATE TABLE returns (
    return_id      INTEGER       PRIMARY KEY,
    order_item_id  INTEGER       NOT NULL REFERENCES order_items (order_item_id),
    return_date    DATE          NOT NULL,
    return_reason  VARCHAR(100),
    quantity       INTEGER       NOT NULL CHECK (quantity > 0)
);
