const router = require('express').Router();
const c = require('../controllers/applicationController');
const v = require('../middleware/validate');

router.get('/', v.validateList, c.list);
router.get('/stats', c.stats);            // must stay above '/:id'
router.post('/', v.validateCreate, c.create);
router.get('/:id', v.validateId, c.getOne);
router.put('/:id', v.validateUpdate, c.update);
router.delete('/:id', v.validateId, c.remove);

module.exports = router;
