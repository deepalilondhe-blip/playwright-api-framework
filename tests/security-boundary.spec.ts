import { test, expect } from '@playwright/test';
import { BookingClient, BookingPayload } from '../clients/BookingClient';

const validPayload: BookingPayload = {
  firstname: 'Deepali',
  lastname: 'Security',
  totalprice: 200,
  depositpaid: true,
  bookingdates: { checkin: '2026-12-01', checkout: '2026-12-05' },
  additionalneeds: 'Breakfast',
};

test.describe('API Security & Boundary Tests', () => {
  let validToken: string;

  test.beforeAll(async ({ request }) => {
    const client = new BookingClient(request);
    validToken = await client.createToken(
      process.env.API_USERNAME || 'admin',
      process.env.API_PASSWORD || 'password123'
    );
  });

  test('Auth Bypass: DELETE without token returns 403 Forbidden', async ({ request }) => {
    const client = new BookingClient(request);
    const createRes = await client.createBooking(validPayload);
    const { bookingid } = await createRes.json();

    const noAuthRes = await request.delete(`/booking/${bookingid}`);
    expect(noAuthRes.status()).toBe(403);

    await client.deleteBooking(bookingid, validToken);
  });

  test('Auth Bypass: PUT without token returns 403 Forbidden', async ({ request }) => {
    const client = new BookingClient(request);
    const createRes = await client.createBooking(validPayload);
    const { bookingid } = await createRes.json();

    const noAuthUpdate = await request.put(`/booking/${bookingid}`, { data: validPayload });
    expect(noAuthUpdate.status()).toBe(403);

    await client.deleteBooking(bookingid, validToken);
  });

  test('Boundary: Empty JSON payload must not return 200 OK', async ({ request }) => {
    const res = await request.post('/booking', { data: {} });
    expect(res.ok()).toBe(false);
    expect([400, 422, 500]).toContain(res.status());
  });

  test('Boundary: Missing required field (firstname) must be rejected', async ({ request }) => {
    const { firstname, ...missingFirstname } = validPayload;
    const res = await request.post('/booking', { data: missingFirstname });
    expect(res.ok()).toBe(false);
  });

  test('Security: SQL injection payload does not crash server (no 500)', async ({ request }) => {
    const client = new BookingClient(request);
    const sqliPayload: BookingPayload = {
      ...validPayload,
      firstname: "' OR '1'='1' --",
    };

    const res = await client.createBooking(sqliPayload);
    expect(res.status()).not.toBe(500);

    if (res.status() === 200) {
      const { bookingid } = await res.json();
      await client.deleteBooking(bookingid, validToken);
    }
  });
});
