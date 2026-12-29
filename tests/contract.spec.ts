import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import fs from 'fs';
import path from 'path';
import { BookingClient } from '../clients/BookingClient';

const openApiSpec = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../contracts/booking-openapi.json'), 'utf-8')
);

const ajv = new Ajv({ strict: false });
for (const [name, schema] of Object.entries(openApiSpec.components.schemas)) {
  ajv.addSchema(schema as object, `#/components/schemas/${name}`);
}

test.describe('OpenAPI Contract Tests', () => {
  test('POST /booking & GET /booking/{id} match OpenAPI 3.0 contract', async ({ request }) => {
    const client = new BookingClient(request);
    const token = await client.createToken(
      process.env.API_USERNAME || 'admin',
      process.env.API_PASSWORD || 'password123'
    );

    const payload = {
      firstname: 'Deepali',
      lastname: 'Contract',
      totalprice: 300,
      depositpaid: true,
      bookingdates: { checkin: '2026-12-01', checkout: '2026-12-05' },
      additionalneeds: 'Breakfast',
    };

    // 1. Validate POST /booking against OpenAPI spec
    const postRes = await client.createBooking(payload);
    const postStatus = String(postRes.status());
    const postSpec = openApiSpec.paths['/booking'].post.responses[postStatus];
    expect(postSpec, `Status ${postStatus} is not documented in OpenAPI spec`).toBeTruthy();
    expect(postRes.headers()['content-type']).toContain('application/json');

    const postBody = await postRes.json();
    const postSchemaRef = postSpec.content['application/json'].schema.$ref;
    const validatePost = ajv.getSchema(postSchemaRef)!;
    expect(validatePost(postBody), JSON.stringify(validatePost.errors)).toBe(true);

    // 2. Validate GET /booking/{id} against OpenAPI spec
    const getRes = await client.getBooking(postBody.bookingid);
    const getStatus = String(getRes.status());
    const getSpec = openApiSpec.paths['/booking/{id}'].get.responses[getStatus];
    expect(getSpec, `Status ${getStatus} is not documented in OpenAPI spec`).toBeTruthy();
    expect(getRes.headers()['content-type']).toContain('application/json');

    const getBody = await getRes.json();
    const getSchemaRef = getSpec.content['application/json'].schema.$ref;
    const validateGet = ajv.getSchema(getSchemaRef)!;
    expect(validateGet(getBody), JSON.stringify(validateGet.errors)).toBe(true);

    // Cleanup
    await client.deleteBooking(postBody.bookingid, token);
  });
});
