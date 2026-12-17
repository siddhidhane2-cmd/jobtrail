const { body, param, query, validationResult } = require('express-validator');
const { STATUSES } = require('../models/Application');

const handle = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return res.status(400).json({ message: 'Validation failed', errors });
};

const fields = (required) => {
  const opt = (chain) => (required ? chain : chain.optional());
  return [
    opt(body('company')).trim().notEmpty().withMessage('Company is required').isLength({ max: 100 }).withMessage('Company must be 100 characters or fewer'),
    opt(body('role')).trim().notEmpty().withMessage('Role is required').isLength({ max: 100 }).withMessage('Role must be 100 characters or fewer'),
    body('location').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Location must be 100 characters or fewer'),
    body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    body('appliedDate').optional({ values: 'falsy' }).isISO8601().withMessage('Applied date must be a valid date'),
    body('salary').optional({ values: 'null' }).isFloat({ min: 0 }).withMessage('Salary must be a number of 0 or more'),
    body('jobUrl').optional({ values: 'falsy' }).trim().isURL({ require_protocol: true }).withMessage('Job URL must start with http:// or https://'),
    body('notes').optional({ values: 'falsy' }).isLength({ max: 1000 }).withMessage('Notes must be 1000 characters or fewer'),
  ];
};

exports.validateCreate = [...fields(true), handle];
exports.validateUpdate = [param('id').isMongoId().withMessage('Invalid application id'), ...fields(false), handle];
exports.validateId = [param('id').isMongoId().withMessage('Invalid application id'), handle];
exports.validateList = [
  query('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be 1 or more'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sort').optional().isIn(['newest', 'oldest', 'company', 'salary_desc']).withMessage('Sort must be newest, oldest, company or salary_desc'),
  handle,
];
