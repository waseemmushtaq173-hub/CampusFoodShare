/**
 * Records for the admin, and recurring surplus schedules for donors.
 *  GET    /api/admin/records                  every donation, person, food request and message (admin only)
 *  GET    /api/admin/records/export?type=...  the same as a CSV file (admin only)
 *  GET    /api/schedules                      my recurring surplus schedules
 *  POST   /api/schedules                      add one
 *  DELETE /api/schedules/:id                  remove one
 *  POST   /api/schedules/:id/posted           remember that today's food was posted
 */
const { USER_ROLES, FOOD_TYPES } = require('../models/schemas');
const { RECORDS_PATH } = require('../storage/db');
const { listRegister, toCsv } = require('./register');

module.exports = function registerRecordRoutes(app, { readDb, writeDb, requireRole, newId }) {
  app.get('/api/admin/records', requireRole(USER_ROLES.ADMIN), (req, res) => {
    writeDb(readDb()); // make sure the register reflects the latest state
    res.json(listRegister(RECORDS_PATH));
  });

  app.get('/api/admin/records/export', requireRole(USER_ROLES.ADMIN), (req, res) => {
    const type = String(req.query.type || 'donations');
    const all = listRegister(RECORDS_PATH);
    if (!Object.prototype.hasOwnProperty.call(all, type)) return res.status(400).json({ error: 'type must be donations, people, requests or messages' });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="campusfoodshare-${type}.csv"`);
    res.send('﻿' + toCsv(all[type]));
  });

  const donorOnly = requireRole(USER_ROLES.DONOR, USER_ROLES.ADMIN);
  const mine = (db, user) => (db.schedules || []).filter((s) => user.role === USER_ROLES.ADMIN || s.userId === user.id);

  app.get('/api/schedules', donorOnly, (req, res) => res.json({ schedules: mine(readDb(), req.user) }));

  app.post('/api/schedules', donorOnly, (req, res) => {
    const b = req.body || {};
    const title = String(b.foodTitle || '').trim();
    const meals = Number(b.quantityMeals);
    const days = Array.isArray(b.days) ? [...new Set(b.days.map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [];
    const loc = b.location || {};
    const errors = [];
    if (title.length < 2) errors.push('Name the food');
    if (!Object.values(FOOD_TYPES).includes(b.foodType)) errors.push('Choose the food type');
    if (!(meals >= 1 && meals <= 5000)) errors.push('Meals must be between 1 and 5000');
    if (!days.length) errors.push('Pick at least one day');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(b.time || ''))) errors.push('Pick a time');
    if (!String(loc.address || '').trim() || !Number.isFinite(Number(loc.lat)) || !Number.isFinite(Number(loc.lng))) errors.push('Pickup place is required');
    if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });
    const db = readDb();
    const schedule = {
      id: newId('sch'), userId: req.user.id, foodTitle: title.slice(0, 140), foodType: b.foodType, quantityMeals: Math.round(meals), days: days.sort(), time: b.time,
      location: { address: String(loc.address).trim().slice(0, 140), lat: Number(loc.lat), lng: Number(loc.lng) }, lastPosted: null, createdAt: new Date().toISOString(),
    };
    db.schedules = [schedule, ...(db.schedules || [])];
    writeDb(db);
    res.status(201).json({ schedule });
  });

  const change = (req, res, apply) => {
    const db = readDb();
    const s = mine(db, req.user).find((x) => x.id === req.params.id);
    if (!s) return res.status(404).json({ error: 'Schedule not found' });
    apply(db, s);
    writeDb(db);
    res.json({ ok: true });
  };
  app.delete('/api/schedules/:id', donorOnly, (req, res) => change(req, res, (db, s) => { db.schedules = db.schedules.filter((x) => x.id !== s.id); }));
  app.post('/api/schedules/:id/posted', donorOnly, (req, res) => change(req, res, (db, s) => { s.lastPosted = new Date().toISOString(); }));
};
