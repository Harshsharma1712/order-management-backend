# Order Management Backend

A backend system built with Node.js (Express.js), MySQL, and Sequelize ORM to manage customers, products, and orders.

## Features

- **Customer Management** - Create and list customers
- **Product Management** - Create and list products with stock tracking
- **Order Management** - Create orders with multiple products, view order details, and cancel orders
- Stock validation and automatic deduction on order creation
- Stock restoration on order cancellation
- Transaction-based order processing for data consistency

## Tech Stack

- Node.js with Express.js
- MySQL
- Sequelize ORM

## Prerequisites

- Node.js (v18 or higher)
- Docker (for running MySQL container)

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/Harshsharma1712/order-management-backend.git
cd order-management-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start MySQL using Docker

Run a MySQL container:

```bash
docker run --name mysql-order-db -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=order_db -p 3306:3306 -d mysql:8
```

This will start a MySQL 8 container with:
- Root password: `root`
- Database `order_db` created automatically
- Port `3306` exposed to localhost

To check if the container is running:

```bash
docker ps
```

To stop/start the container later:

```bash
docker stop mysql-order-db
docker start mysql-order-db
```

### 4. Environment configuration

Copy the sample environment file and update it with your database credentials:

```bash
cp .sample.env .env
```

Edit `.env` with your configuration:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=order_db
DB_DIALECT=mysql
PORT=3000
```

### 5. Database setup

The database `order_db` is already created by the Docker container. Tables will be automatically created/synced when the server starts.

Alternatively, you can import the provided database backup:

```bash
docker exec -i mysql-order-db mysql -u root -proot order_db < database_backup.sql
```

### 6. Run the project

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

The server will start on `http://localhost:3000`.

## API Endpoints

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/`      | Health check |

### Customers

| Method | Endpoint          | Description          |
|--------|-------------------|----------------------|
| POST   | `/api/customers`  | Create a customer    |
| GET    | `/api/customers`  | Get all customers    |

### Products

| Method | Endpoint         | Description         |
|--------|------------------|---------------------|
| POST   | `/api/products`  | Create a product    |
| GET    | `/api/products`  | Get all products    |

### Orders

| Method | Endpoint                  | Description        |
|--------|---------------------------|--------------------|
| POST   | `/api/orders`             | Create an order    |
| GET    | `/api/orders/:id`         | Get order details  |
| PATCH  | `/api/orders/:id/cancel`  | Cancel an order    |

## API Request Examples

### Create Customer

```json
POST /api/customers
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "1234567890",
  "address": "123 Main Street, City"
}
```

### Create Product

```json
POST /api/products
{
  "name": "Wireless Mouse",
  "description": "Ergonomic wireless mouse",
  "price": 29.99,
  "stock": 100
}
```

### Create Order

```json
POST /api/orders
{
  "customerId": 1,
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 2, "quantity": 1 }
  ]
}
```

## Postman Collection

Import the `postman_collection.json` file into Postman to test all APIs. The collection uses a `baseUrl` variable set to `http://localhost:3000`. This collection has data for directely testing

## Database Backup

A database backup file (`database_backup.sql`) is included in the repository root. It contains the schema for all tables.
