const ALLOWED_CATEGORIES = ['Electronics', 'Textiles', 'Chemicals', 'Furniture', 'Pharma'];
const ALLOWED_UNITS = ['units', 'kg', 'litres'];

function validateStockEntry(body) {
  const errors = [];

  if (!body.warehouse_id) {
    errors.push({ field: 'warehouse_id', message: 'is required' });
  } else if (!/^[A-Z0-9-]{2,20}$/.test(body.warehouse_id)) {
    errors.push({ field: 'warehouse_id', message: 'must be 2-20 characters, only uppercase A-Z, 0-9, and hyphens' });
  }

  if (!body.category) {
    errors.push({ field: 'category', message: 'is required' });
  } else if (!ALLOWED_CATEGORIES.includes(body.category)) {
    errors.push({ field: 'category', message: 'must be one of: ' + ALLOWED_CATEGORIES.join(', ') });
  }

  if (!body.item_name) {
    errors.push({ field: 'item_name', message: 'is required' });
  } else if (body.item_name.length < 1 || body.item_name.length > 100) {
    errors.push({ field: 'item_name', message: 'must be between 1 and 100 characters' });
  }

  if (body.week_number === undefined || body.week_number === null) {
    errors.push({ field: 'week_number', message: 'is required' });
  } else if (!Number.isInteger(body.week_number) || body.week_number < 1 || body.week_number > 52) {
    errors.push({ field: 'week_number', message: 'must be between 1 and 52' });
  }

  if (body.quantity === undefined || body.quantity === null) {
    errors.push({ field: 'quantity', message: 'is required' });
  } else if (!Number.isInteger(body.quantity) || body.quantity < 0) {
    errors.push({ field: 'quantity', message: 'must be greater than or equal to 0' });
  }

  if (!body.unit) {
    errors.push({ field: 'unit', message: 'is required' });
  } else if (!ALLOWED_UNITS.includes(body.unit)) {
    errors.push({ field: 'unit', message: 'must be one of: ' + ALLOWED_UNITS.join(', ') });
  }

  if (!body.recorded_by) {
    errors.push({ field: 'recorded_by', message: 'is required' });
  } else if (body.recorded_by.length < 1 || body.recorded_by.length > 80) {
    errors.push({ field: 'recorded_by', message: 'must be between 1 and 80 characters' });
  }

  return errors;
}

module.exports = { validateStockEntry };
