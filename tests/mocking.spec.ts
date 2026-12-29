import { test, expect } from '@playwright/test';

const mockHtml = `
<!DOCTYPE html>
<html>
  <body>
    <button id="load" onclick="loadBookings()">Load Bookings</button>
    <div id="status"></div>
    <ul id="list"></ul>
    <script>
      async function loadBookings() {
        document.getElementById('status').textContent = 'Loading...';
        try {
          const res = await fetch('https://restful-booker.herokuapp.com/booking');
          if (!res.ok) {
            document.getElementById('status').textContent = 'Error: ' + res.status;
            return;
          }
          const data = await res.json();
          document.getElementById('status').textContent = 'Loaded ' + data.length + ' bookings';
          document.getElementById('list').innerHTML = data
            .map(b => '<li>' + b.firstname + '</li>')
            .join('');
        } catch (e) {
          document.getElementById('status').textContent = 'Network Failed';
        }
      }
    </script>
  </body>
</html>
`;

test.describe('API Mocking with Playwright page.route()', () => {
  test('Mock 200 OK response with fake bookings', async ({ page }) => {
    await page.route('**/booking', async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Access-Control-Allow-Origin': '*' },
        contentType: 'application/json',
        body: JSON.stringify([
          { bookingid: 1, firstname: 'Deepali' },
          { bookingid: 2, firstname: 'Aarav' },
        ]),
      });
    });

    await page.setContent(mockHtml);
    await page.click('#load');

    await expect(page.locator('#status')).toHaveText('Loaded 2 bookings');
    await expect(page.locator('#list li')).toHaveText(['Deepali', 'Aarav']);
  });

  test('Mock 500 Server Error to verify UI error handling', async ({ page }) => {
    await page.route('**/booking', async (route) => {
      await route.fulfill({
        status: 500,
        headers: { 'Access-Control-Allow-Origin': '*' },
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' }),
      });
    });

    await page.setContent(mockHtml);
    await page.click('#load');

    await expect(page.locator('#status')).toHaveText('Error: 500');
  });
});
