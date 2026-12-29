import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { BookingClient, BookingPayload } from '../clients/BookingClient';
import { validateCreateBookingSchema } from '../schemas/booking.schema';

const bookings: BookingPayload[] = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../data/bookings.json'), 'utf-8')
);

test.describe('Restful Booker API Automation Suite', () => {
  let token: string;

  test.beforeAll(async ({ request }) => {
    const client = new BookingClient(request);
    token = await client.createToken(
      process.env.API_USERNAME || 'admin',
      process.env.API_PASSWORD || 'password123'
    );
    expect(token).toBeTruthy();
  });

  for (const bookingData of bookings) {
    test(`E2E CRUD + Schema for ${bookingData.firstname} ${bookingData.lastname}`, async ({ request }) => {
      const client = new BookingClient(request);

      // 1. Create Booking + Schema Validation
      const createRes = await client.createBooking(bookingData);
      expect(createRes.status()).toBe(200);

      const createdBody = await createRes.json();
      const isValidSchema = validateCreateBookingSchema(createdBody);
      expect(isValidSchema, JSON.stringify(validateCreateBookingSchema.errors)).toBe(true);
      expect(createdBody.booking.firstname).toBe(bookingData.firstname);

      const bookingId: number = createdBody.bookingid;

      // 2. Update Booking using Token
      const updatedPayload: BookingPayload = {
        ...bookingData,
        totalprice: 999,
        additionalneeds: 'Lunch',
      };
      const updateRes = await client.updateBooking(bookingId, updatedPayload, token);
      expect(updateRes.status()).toBe(200);
      const updatedBody = await updateRes.json();
      expect(updatedBody.totalprice).toBe(999);
      expect(updatedBody.additionalneeds).toBe('Lunch');

      // 3. Delete Booking using Token
      const deleteRes = await client.deleteBooking(bookingId, token);
      expect(deleteRes.status()).toBe(201);

      // 4. Negative Verify: Deleted Booking returns 404
      const getDeletedRes = await client.getBooking(bookingId);
      expect(getDeletedRes.status()).toBe(404);
    });
  }

  test('Negative: Update with invalid token returns 403 Forbidden', async ({ request }) => {
    const client = new BookingClient(request);
    const createRes = await client.createBooking(bookings[0]);
    const { bookingid } = await createRes.json();

    const badUpdateRes = await client.updateBooking(bookingid, bookings[0], 'wrongtoken123');
    expect(badUpdateRes.status()).toBe(403);

    // Cleanup
    await client.deleteBooking(bookingid, token);
  });

  test('Negative: Non-existent booking ID returns 404 Not Found', async ({ request }) => {
    const client = new BookingClient(request);
    const res = await client.getBooking(99999999);
    expect(res.status()).toBe(404);
  });
});
