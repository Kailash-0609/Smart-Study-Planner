const router = require('express').Router();
router.get('/', require('../middleware/auth'), require('../controllers/progressController').summary);
module.exports = router;
