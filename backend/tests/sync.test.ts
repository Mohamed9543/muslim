import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

async function tokenFor(email: string): Promise<string> {
  const res = await request(app).post('/api/v1/auth/register').send({ name: 'Sync Tester', email, password: 'TestPass123!' });
  return res.body.data.accessToken;
}

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

describe('Daily goals merge (multi-device)', () => {
  it('never lowers a day counter when a device with less progress syncs later', async () => {
    const t = await tokenFor('goals1@noor.app');
    await request(app).put('/api/v1/daily-goals').set(auth(t)).send({ date: '2026-12-14', quranPagesRead: 12, dhikrCompleted: 300 }).expect(200);
    const res = await request(app).put('/api/v1/daily-goals').set(auth(t)).send({ date: '2026-12-14', quranPagesRead: 4, dhikrCompleted: 500 }).expect(200);
    expect(res.body.data.quranPagesRead).toBe(12);
    expect(res.body.data.dhikrCompleted).toBe(500);
  });

  it('rejects malformed dates and out-of-range values', async () => {
    const t = await tokenFor('goals2@noor.app');
    await request(app).put('/api/v1/daily-goals').set(auth(t)).send({ date: '14-12-2026', quranPagesRead: 1 }).expect(422);
    await request(app).put('/api/v1/daily-goals').set(auth(t)).send({ date: '2026-12-14', quranPagesRead: -3 }).expect(422);
    await request(app).get('/api/v1/daily-goals/history?limit=100000').set(auth(t)).expect(422);
  });

  it('keeps each user\'s history separate', async () => {
    const a = await tokenFor('goals3a@noor.app');
    const b = await tokenFor('goals3b@noor.app');
    await request(app).put('/api/v1/daily-goals').set(auth(a)).send({ date: '2026-12-13', quranPagesRead: 7 }).expect(200);
    const res = await request(app).get('/api/v1/daily-goals/history').set(auth(b)).expect(200);
    expect(res.body.data).toHaveLength(0);
  });
});

describe('User statistics', () => {
  it('requires authentication', async () => {
    await request(app).put('/api/v1/statistics').send({ totalPagesRead: 5 }).expect(401);
  });

  it('merges totals with max and tracks the longest streak', async () => {
    const t = await tokenFor('stats1@noor.app');
    await request(app).put('/api/v1/statistics').set(auth(t)).send({ totalPagesRead: 40, currentStreakDays: 6, totalDhikrCount: 1000 }).expect(200);
    const res = await request(app).put('/api/v1/statistics').set(auth(t)).send({ totalPagesRead: 10, currentStreakDays: 2 }).expect(200);
    expect(res.body.data.totalPagesRead).toBe(40);
    expect(res.body.data.totalDhikrCount).toBe(1000);
    expect(res.body.data.currentStreakDays).toBe(2);
    expect(res.body.data.longestStreakDays).toBe(6);
  });

  it('rejects non-integer counters', async () => {
    const t = await tokenFor('stats2@noor.app');
    await request(app).put('/api/v1/statistics').set(auth(t)).send({ totalPagesRead: 'lots' }).expect(422);
  });
});

describe('Khatma ownership and merge', () => {
  it('creates, pauses and merges read pages', async () => {
    const t = await tokenFor('khatma1@noor.app');
    const created = await request(app).post('/api/v1/khatmas').set(auth(t)).send({ title: 'ختمة 30 يومًا', targetDays: 30, readPages: [2, 3] }).expect(201);
    const id = created.body.data._id;

    await request(app).put(`/api/v1/khatmas/${id}`).set(auth(t)).send({ readPages: [3, 4, 5] }).expect(200);
    const paused = await request(app).put(`/api/v1/khatmas/${id}`).set(auth(t)).send({ status: 'paused', pausedDays: 2 }).expect(200);
    expect(paused.body.data.status).toBe('paused');
    expect([...paused.body.data.readPages].sort((x: number, y: number) => x - y)).toEqual([2, 3, 4, 5]);
    expect(paused.body.data.pausedDays).toBe(2);
  });

  it('rejects page numbers outside the printed Mushaf', async () => {
    const t = await tokenFor('khatma2@noor.app');
    await request(app).post('/api/v1/khatmas').set(auth(t)).send({ title: 'x', readPages: [1] }).expect(422);
    await request(app).post('/api/v1/khatmas').set(auth(t)).send({ title: 'x', readPages: [605] }).expect(422);
    await request(app).post('/api/v1/khatmas').set(auth(t)).send({ title: 'x', status: 'deleted' }).expect(422);
  });

  it('does not let another user read, change or delete a khatma', async () => {
    const owner = await tokenFor('khatma3a@noor.app');
    const other = await tokenFor('khatma3b@noor.app');
    const created = await request(app).post('/api/v1/khatmas').set(auth(owner)).send({ title: 'خاصة', targetDays: 7 }).expect(201);
    const id = created.body.data._id;

    await request(app).get(`/api/v1/khatmas/${id}`).set(auth(other)).expect(404);
    await request(app).put(`/api/v1/khatmas/${id}`).set(auth(other)).send({ status: 'completed' }).expect(404);
    await request(app).delete(`/api/v1/khatmas/${id}`).set(auth(other)).expect(404);
    const list = await request(app).get('/api/v1/khatmas').set(auth(other)).expect(200);
    expect(list.body.data).toHaveLength(0);

    const still = await request(app).get(`/api/v1/khatmas/${id}`).set(auth(owner)).expect(200);
    expect(still.body.data.khatma.status).toBe('active');
  });

  it('ignores a userId supplied in the body', async () => {
    const a = await tokenFor('khatma4a@noor.app');
    const b = await tokenFor('khatma4b@noor.app');
    const me = await request(app).get('/api/v1/auth/me').set(auth(b));
    const bId = me.body.data?.id ?? me.body.data?._id;
    await request(app).post('/api/v1/khatmas').set(auth(a)).send({ title: 'حقن', userId: bId }).expect(201);
    const listB = await request(app).get('/api/v1/khatmas').set(auth(b)).expect(200);
    expect(listB.body.data).toHaveLength(0);
  });
});
