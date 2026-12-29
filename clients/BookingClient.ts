import { APIRequestContext } from '@playwright/test';

export interface BookingPayload {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: {
    checkin: string;
    checkout: string;
  };
  additionalneeds: string;
}

export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  async createToken(username: string, password: string): Promise<string> {
    const res = await this.request.post('/auth', {
      data: { username, password },
    });
    const body = await res.json();
    return body.token;
  }

  async createBooking(payload: BookingPayload) {
    return this.request.post('/booking', { data: payload });
  }

  async getBooking(id: number) {
    return this.request.get(`/booking/${id}`);
  }

  async updateBooking(id: number, payload: BookingPayload, token: string) {
    return this.request.put(`/booking/${id}`, {
      headers: { Cookie: `token=${token}` },
      data: payload,
    });
  }

  async deleteBooking(id: number, token: string) {
    return this.request.delete(`/booking/${id}`, {
      headers: { Cookie: `token=${token}` },
    });
  }
}
