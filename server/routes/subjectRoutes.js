const router = require('express').Router();
const c = require('../controllers/subjectController');
router.use(require('../middleware/auth'));
router.route('/').get(c.list).post(c.create);
router.route('/:id').put(c.update).delete(c.remove);
module.exports = router;
