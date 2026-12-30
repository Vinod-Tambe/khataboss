export const getEmptyVehicleData = () => ({
  category: '',
  vehicleType: '',
  condition: 'Used',
  vehicleUsage: 'Personal',
  brand: '',
  model: '',
  variant: '',
  manufacturingYear: '',
  registrationNo: '',
  chassisNo: '',
  engineNo: '',
  fuelType: '',
  kmDriven: '',
  colour: '',
  ownerCount: '',
  rcExpiryDate: '',
  marketValue: '',
  assessedValue: '',
  registrationDate: '',
  rtoOffice: '',
  insuranceCompany: '',
  policyNumber: '',
  insuranceExpiry: '',
  fitnessExpiry: '',
  permitExpiry: '',
  pucExpiry: '',
});

export const VEHICLE_CATEGORIES = [
  '',
  'Two Wheeler',
  'Four Wheeler',
  'Commercial Vehicle',
  'Other',
];

export const VEHICLE_TYPES = [
  '',
  'Bike',
  'Scooter',
  'Car',
  'SUV',
  'MUV',
  'Truck',
  'Bus',
  'Tractor',
  'Other',
];

export const VEHICLE_CONDITIONS = ['Used', 'New'];

export const VEHICLE_USAGE_OPTIONS = ['Personal', 'Commercial'];

export const VEHICLE_BRANDS = [
  '',
  'Maruti Suzuki',
  'Hyundai',
  'Tata',
  'Mahindra',
  'Honda',
  'Toyota',
  'Kia',
  'Renault',
  'Ford',
  'Bajaj',
  'Hero',
  'TVS',
  'Yamaha',
  'Royal Enfield',
  'Other',
];

export const VEHICLE_FUEL_TYPES = ['', 'Petrol', 'Diesel', 'CNG', 'LPG', 'Electric', 'Hybrid'];

export const buildVehicleYearOptions = () => {
  const current = new Date().getFullYear();
  const years = [''];
  for (let y = current; y >= current - 35; y -= 1) {
    years.push(String(y));
  }
  return years;
};

export const validateVehicleCollateral = (vehicleData) => {
  const required = [
    ['category', 'Vehicle category'],
    ['vehicleType', 'Vehicle type'],
    ['condition', 'Condition'],
    ['vehicleUsage', 'Vehicle usage'],
    ['brand', 'Brand'],
    ['model', 'Model'],
    ['manufacturingYear', 'Manufacturing year'],
    ['registrationNo', 'Registration no.'],
    ['fuelType', 'Fuel type'],
    ['marketValue', 'Market value'],
    ['assessedValue', 'Assessed value'],
  ];
  for (const [key, label] of required) {
    if (!String(vehicleData[key] ?? '').trim()) {
      return `Please fill ${label} in Vehicle Information`;
    }
  }
  return null;
};

const formatVehicleDocPath = (path) => {
  if (!path) return "-";
  if (typeof path === "string") return path;
  if (typeof path === "object" && path.path) return path.path;
  try {
    return JSON.stringify(path);
  } catch {
    return String(path);
  }
};

export const serializeVehicleOtherInfo = (
  vehicleData,
  includeRegistration,
  imageAttachments = []
) => {
  const lines = [
    '[Vehicle loan]',
    `Category: ${vehicleData.category}`,
    `Type: ${vehicleData.vehicleType}`,
    `Condition: ${vehicleData.condition}`,
    `Usage: ${vehicleData.vehicleUsage}`,
    `Brand / Model: ${vehicleData.brand} ${vehicleData.model}${vehicleData.variant ? ` ${vehicleData.variant}` : ''}`,
    `Year: ${vehicleData.manufacturingYear}`,
    `Registration: ${vehicleData.registrationNo}`,
    `Chassis: ${vehicleData.chassisNo || '-'}`,
    `Engine: ${vehicleData.engineNo || '-'}`,
    `Fuel: ${vehicleData.fuelType}`,
    `KM: ${vehicleData.kmDriven || '-'}`,
    `Colour: ${vehicleData.colour || '-'}`,
    `Owners: ${vehicleData.ownerCount || '-'}`,
    `RC expiry: ${vehicleData.rcExpiryDate || '-'}`,
    `Market value: ${vehicleData.marketValue}`,
    `Assessed value: ${vehicleData.assessedValue}`,
  ];
  if (imageAttachments.length) {
    lines.push("--- Vehicle images & documents ---");
    imageAttachments.forEach((img, index) => {
      const label = img.label || `Image ${index + 1}`;
      const notePart = img.note ? ` — ${img.note}` : "";
      lines.push(`${index + 1}. ${label}${notePart}: ${formatVehicleDocPath(img.path)}`);
    });
  }
  if (includeRegistration) {
    lines.push(
      '--- Registration & Insurance ---',
      `Registration date: ${vehicleData.registrationDate || '-'}`,
      `RTO: ${vehicleData.rtoOffice || '-'}`,
      `Insurance: ${vehicleData.insuranceCompany || '-'}`,
      `Policy: ${vehicleData.policyNumber || '-'}`,
      `Insurance expiry: ${vehicleData.insuranceExpiry || '-'}`,
      `Fitness expiry: ${vehicleData.fitnessExpiry || '-'}`,
      `Permit expiry: ${vehicleData.permitExpiry || '-'}`,
      `PUC expiry: ${vehicleData.pucExpiry || '-'}`
    );
  }
  return lines.join('\n');
};