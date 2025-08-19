import { neon } from "@neondatabase/serverless";

// Create a Neon client
const sql = neon(process.env.DATABASE_URL!);

// Define types for our order items
export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

// Initialize the database schema if it doesn't exist
export async function initDb() {
  try {
    // Create newsletter_subscribers table
    await sql`
      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Create contact_messages table
    await sql`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id SERIAL PRIMARY KEY,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        order_id VARCHAR(255),
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Create orders table
    await sql`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(255) PRIMARY KEY,
        customer_first_name VARCHAR(255) NOT NULL,
        customer_last_name VARCHAR(255) NOT NULL,
        customer_email VARCHAR(255) NOT NULL,
        shipping_address TEXT NOT NULL,
        shipping_city VARCHAR(255) NOT NULL,
        shipping_postal_code VARCHAR(20) NOT NULL,
        shipping_country VARCHAR(255) NOT NULL,
        items JSONB NOT NULL,
        subtotal DECIMAL(10,2) NOT NULL,
        shipping_cost DECIMAL(10,2) NOT NULL,
        total DECIMAL(10,2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    return { success: true };
  } catch (error) {
    console.error("Error initializing database:", error);
    return { success: false, error };
  }
}

// Add a subscriber to the newsletter
export async function addSubscriber(email: string) {
  try {
    // Check if subscriber already exists
    const existingSubscriber = await sql`
      SELECT id FROM newsletter_subscribers WHERE email = ${email}
    `;

    if (existingSubscriber.length > 0) {
      return {
        success: true,
        data: null,
        isNewSubscriber: false,
      };
    }

    // Insert new subscriber
    const result = await sql`
      INSERT INTO newsletter_subscribers (email)
      VALUES (${email})
      RETURNING id, email, created_at
    `;

    return {
      success: true,
      data: result[0],
      isNewSubscriber: true,
    };
  } catch (error) {
    console.error("Error adding subscriber:", error);
    return { success: false, error };
  }
}

// Save a contact message
export async function saveContactMessage(
  firstName: string,
  lastName: string,
  email: string,
  orderId: string,
  message: string,
) {
  try {
    const result = await sql`
      INSERT INTO contact_messages (first_name, last_name, email, order_id, message)
      VALUES (${firstName}, ${lastName}, ${email}, ${orderId}, ${message})
      RETURNING id, first_name, last_name, email, order_id, message, created_at
    `;

    return {
      success: true,
      data: result[0],
    };
  } catch (error) {
    console.error("Error saving contact message:", error);
    return { success: false, error };
  }
}

// Save an order
export async function saveOrder(
  orderId: string,
  customerFirstName: string,
  customerLastName: string,
  customerEmail: string,
  shippingAddress: string,
  shippingCity: string,
  shippingPostalCode: string,
  shippingCountry: string,
  items: OrderItem[],
  subtotal: number,
  shippingCost: number,
  total: number,
) {
  try {
    const result = await sql`
      INSERT INTO orders (
        id, customer_first_name, customer_last_name, customer_email,
        shipping_address, shipping_city, shipping_postal_code, shipping_country,
        items, subtotal, shipping_cost, total, status
      )
      VALUES (
        ${orderId}, ${customerFirstName}, ${customerLastName}, ${customerEmail},
        ${shippingAddress}, ${shippingCity}, ${shippingPostalCode}, ${shippingCountry},
        ${JSON.stringify(items)}, ${subtotal}, ${shippingCost}, ${total}, 'pending'
      )
      RETURNING *
    `;

    return {
      success: true,
      data: result[0],
    };
  } catch (error) {
    console.error("Error saving order:", error);
    return { success: false, error };
  }
}

// Get order by ID
export async function getOrderById(orderId: string) {
  try {
    const result = await sql`
      SELECT * FROM orders WHERE id = ${orderId}
    `;

    return {
      success: true,
      data: result.length > 0 ? result[0] : null,
    };
  } catch (error) {
    console.error("Error fetching order:", error);
    return { success: false, error };
  }
}
