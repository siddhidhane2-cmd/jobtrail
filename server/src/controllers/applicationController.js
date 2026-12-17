const Application = require('../models/Application');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SORTS = { newest: { appliedDate: -1, _id: -1 }, oldest: { appliedDate: 1, _id: 1 }, company: { company: 1 }, salary_desc: { salary: -1, _id: -1 } };
const ALLOWED = ['company', 'role', 'location', 'status', 'appliedDate', 'salary', 'jobUrl', 'notes'];
const pick = (obj) => Object.fromEntries(ALLOWED.filter((k) => k in obj).map((k) => [k, obj[k]]));

exports.list = async (req, res, next) => {
  try {
    const { status, search, sort = 'newest' } = req.query;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;

    const filter = {};
    if (status) filter.status = status;
    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ company: rx }, { role: rx }];
    }

    const [items, total] = await Promise.all([
      Application.find(filter).sort(SORTS[sort]).skip((page - 1) * limit).limit(limit),
      Application.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) { next(err); }
};

exports.stats = async (req, res, next) => {
  try {
    const rows = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    const byStatus = Application.STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
    rows.forEach((r) => { byStatus[r._id] = r.count; });
    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    res.json({ total, byStatus });
  } catch (err) { next(err); }
};

exports.getOne = async (req, res, next) => {
  try {
    const doc = await Application.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Application not found' });
    res.json(doc);
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const doc = await Application.create(pick(req.body));
    res.status(201).json(doc);
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const doc = await Application.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ message: 'Application not found' });
    res.json(doc);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const doc = await Application.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Application not found' });
    res.status(204).end();
  } catch (err) { next(err); }
};
