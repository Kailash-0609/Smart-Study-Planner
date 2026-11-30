const router = require('express').Router();
const c = require('../controllers/topicController');
router.use(require('../middleware/auth'));
router.route('/').get(c.list).post(c.create);
router.patch('/:id/status', c.setStatus);
router.route('/:id').put(c.update).delete(c.remove);
module.exports = router;
