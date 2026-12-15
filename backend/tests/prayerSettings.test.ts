import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

async function registerAndGetToken(email: string): Promise<string> {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Prayer Tester', email, password: 'TestPass123!' });
  return res.body.data.accessToken;
}

describe('Prayer settings routes', () => {
  it('rejects unauthenticated access', async () => {
    const res = await request(app).get('/api/v1/prayer-settings');
    expect(res.status).toBe(401);
  });

  it('returns 404 before any settings are created', async () => {
    const token = await registerAndGetToken('prayer1@noor.app');
    const res = await request(app).get('/api/v1/prayer-settings').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('creates prayer settings via PUT (upsert)', async () => {
    const token = await registerAndGetToken('prayer2@noor.app');

    const res = await request(app)
      .put('/api/v1/prayer-settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ city: 'Cairo', country: 'Egypt', calcMethod: 5, madhab: 'shafi' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.city).toBe('Cairo');
    expect(res.body.data.madhab).toBe('shafi');
  });

  it('fetches previously created prayer settings', async () => {
    const token = await registerAndGetToken('prayer3@noor.app');

    await request(app)
      .put('/api/v1/prayer-settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ city: 'Riyadh' });

    const res = await request(app).get('/api/v1/prayer-settings').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.city).toBe('Riyadh');
  });

  it('rejects an invalid madhab value', async () => {
    const token = await registerAndGetToken('prayer4@noor.app');

    const res = await request(app)
      .put('/api/v1/prayer-settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ city: 'Cairo', madhab: 'invalid_madhab' });

    expect(res.status).toBe(422);
  });
});
