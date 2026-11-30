const router = require('express').Router();
const c = require('../controllers/scheduleController');
router.use(require('../middleware/auth'));
router.post('/generate', c.generate);
router.post('/auto-adjust', c.autoAdjust);
router.route('/').get(c.list).post(c.create);
router.route('/:id').put(c.update).delete(c.remove);
module.exports = router;
