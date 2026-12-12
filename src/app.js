const express = require('express');
const path = require('path');
const db = require('../db');
const utils = require('./lib/utils');
const { asyncRoute } = require('./middleware/asyncRoute');
const flashMessages = require('./middleware/flashMessages');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Body parsing
app.use(express.urlencoded({ extended: false }));

// Flash messages middleware
app.use(flashMessages);

// app.locals helpers
app.locals.dateInput = utils.dateInput;
app.locals.formatDate = utils.formatDate;
app.locals.formatDateTime = utils.formatDateTime;
app.locals.money = utils.money;

// Feature routers
app.use('/', require('./app/dashboard/routes'));
app.use('/branches', require('./app/branch/routes'));
app.use('/employees', require('./app/employee/routes'));
app.use('/clients', require('./app/client/routes'));
app.use('/accounts', require('./app/account/routes'));
app.use('/cards', require('./app/card/routes'));
app.use('/transactions', require('./app/transaction/routes'));
app.use('/reports', require('./app/report/routes'));

// 404 handler
app.use(notFound);

// 500 error handler
app.use(errorHandler);

module.exports = app;