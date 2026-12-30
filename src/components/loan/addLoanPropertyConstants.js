export const getEmptyPropertyData = () => ({
  propertyType: '',
  propertySubtype: '',
  ownershipType: '',
  propertyStatus: '',
  ownerName: '',
  buildingName: '',
  unitPlotNo: '',
  surveyGatCtsNo: '',
  propertyArea: '',
  areaUnit: 'Sq. Ft.',
  constructionYear: '',
  addressLine: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
  marketValue: '',
  assessedValue: '',
  valuationDate: '',
  valuerName: '',
  existingMortgage: 'No',
  registrationRef: '',
  registrationDate: '',
  subRegistrar: '',
  encumbranceNotes: '',
  mortgageLender: '',
  mortgageOutstanding: '',
  mortgageAccountNo: '',
  mortgageNotes: '',
});

export const PROPERTY_TYPES = [
  '',
  'Residential',
  'Commercial',
  'Agricultural Land',
  'Industrial',
  'Plot / Land',
  'Other',
];

export const PROPERTY_SUBTYPES = [
  '',
  'Apartment / Flat',
  'Independent House',
  'Villa / Bungalow',
  'Row House',
  'Shop',
  'Office',
  'Warehouse',
  'Factory',
  'Plot',
  'Farm Land',
  'Other',
];

export const PROPERTY_OWNERSHIP_TYPES = ['', 'Freehold', 'Leasehold', 'Co-operative', 'Power of Attorney', 'Other'];

export const PROPERTY_STATUS_OPTIONS = [
  '',
  'Ready to move',
  'Under construction',
  'Vacant',
  'Rented',
  'Self-occupied',
];

export const AREA_UNITS = ['Sq. Ft.', 'Sq. Mt.', 'Sq. Yd.', 'Acre', 'Guntha'];

export const EXISTING_MORTGAGE_OPTIONS = ['No', 'Yes'];

export const computePropertyAgeYears = (constructionYear) => {
  const year = parseInt(String(constructionYear || '').trim(), 10);
  if (!year || Number.isNaN(year)) return '';
  const age = new Date().getFullYear() - year;
  return age >= 0 ? String(age) : '';
};

export const validatePropertyCollateral = (propertyData) => {
  const required = [
    ['propertyType', 'Property type'],
    ['propertySubtype', 'Property subtype'],
    ['ownerName', 'Owner name'],
    ['addressLine', 'Full address'],
    ['city', 'City / Village'],
    ['marketValue', 'Market value'],
    ['assessedValue', 'Assessed value'],
  ];
  for (const [key, label] of required) {
    if (!String(propertyData[key] ?? '').trim()) {
      return `Please fill ${label} in Property Information`;
    }
  }
  return null;
};

const formatPropertyDocPath = (path) => {
  if (!path) return '-';
  if (typeof path === 'string') return path;
  if (typeof path === 'object' && path.path) return path.path;
  try {
    return JSON.stringify(path);
  } catch {
    return String(path);
  }
};

export const serializePropertyOtherInfo = (
  propertyData,
  imageAttachments = [],
  includeTitleRegistrationMortgage = false
) => {
  const area = propertyData.propertyArea
    ? `${propertyData.propertyArea} ${propertyData.areaUnit || 'Sq. Ft.'}`
    : '-';

  const lines = [
    '[Property loan]',
    '--- Property details ---',
    `Type: ${propertyData.propertyType}`,
    `Subtype: ${propertyData.propertySubtype}`,
    `Ownership: ${propertyData.ownershipType || '-'}`,
    `Status: ${propertyData.propertyStatus || '-'}`,
    `Owner: ${propertyData.ownerName}`,
    `Building: ${propertyData.buildingName || '-'}`,
    `Unit / Plot: ${propertyData.unitPlotNo || '-'}`,
    `Survey / Gat / CTS: ${propertyData.surveyGatCtsNo || '-'}`,
    `Area: ${area}`,
    `Construction year: ${propertyData.constructionYear || '-'}`,
    `Property age (years): ${computePropertyAgeYears(propertyData.constructionYear) || '-'}`,
    '--- Property address ---',
    `Address: ${propertyData.addressLine}`,
    `City / Village: ${propertyData.city}`,
    `District: ${propertyData.district || '-'}`,
    `State: ${propertyData.state || '-'}`,
    `PIN: ${propertyData.pincode || '-'}`,
    '--- Valuation & existing mortgage ---',
    `Market value: ${propertyData.marketValue}`,
    `Assessed value: ${propertyData.assessedValue}`,
    `Valuation date: ${propertyData.valuationDate || '-'}`,
    `Valuer: ${propertyData.valuerName || '-'}`,
    `Existing mortgage: ${propertyData.existingMortgage || 'No'}`,
  ];

  if (propertyData.existingMortgage === 'Yes') {
    lines.push(
      `Existing lender: ${propertyData.mortgageLender || '-'}`,
      `Outstanding amount: ${propertyData.mortgageOutstanding || '-'}`
    );
  }

  if (includeTitleRegistrationMortgage) {
    lines.push(
      '--- Title, Registration & Mortgage Lien ---',
      `Registration ref.: ${propertyData.registrationRef || '-'}`,
      `Registration date: ${propertyData.registrationDate || '-'}`,
      `Sub-registrar: ${propertyData.subRegistrar || '-'}`,
      `Encumbrance / notes: ${propertyData.encumbranceNotes || '-'}`,
      ...(propertyData.existingMortgage !== 'Yes'
        ? [
            `Existing lender: ${propertyData.mortgageLender || '-'}`,
            `Outstanding amount: ${propertyData.mortgageOutstanding || '-'}`,
          ]
        : []),
      `Loan / account no.: ${propertyData.mortgageAccountNo || '-'}`,
      `Mortgage notes: ${propertyData.mortgageNotes || '-'}`
    );
  }

  if (imageAttachments.length) {
    lines.push('--- Property images & documents ---');
    imageAttachments.forEach((img, index) => {
      const label = img.label || `Image ${index + 1}`;
      const notePart = img.note ? ` — ${img.note}` : '';
      lines.push(`${index + 1}. ${label}${notePart}: ${formatPropertyDocPath(img.path)}`);
    });
  }

  return lines.join('\n');
};