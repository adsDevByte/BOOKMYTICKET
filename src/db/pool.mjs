import pg from "pg";

const pool = new pg.Pool({
  host: "127.0.0.1",           // ✅ force IPv4
  port: 5432,                  // ✅ hardcode for now
  user: "postgres",
  password: "admin123",
  database: "bookmyticket",
});

export default pool;
