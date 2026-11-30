const router = require('express').Router();
const c = require('../controllers/authController');
router.use(require('../middleware/auth'));
router.put('/', c.updateProfile);
router.put('/password', c.changePassword);
module.exports = router;
