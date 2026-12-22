const express = require('express');
const { auth } = require('./auth');
const { search } = require('./search');
const { getOrder, getInvoice } = require('./orders');
const { updateProfile } = require('./profile');

const wrap = (h) => (req, res, next) => h(req, res, next).catch(next);

const app = express();
app.use(express.json({ limit: '100kb' }));
app.use(auth);
app.get('/orders/search', wrap(search));
app.get('/orders/:id', wrap(getOrder));
app.get('/invoices/:id', wrap(getInvoice));
app.patch('/me', wrap(updateProfile));

module.exports = app;
