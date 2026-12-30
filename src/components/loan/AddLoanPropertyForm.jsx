import React, { useMemo } from 'react';
import ProfileDocumentsSection from '../common/ProfileDocumentsSection';
import {
  AREA_UNITS,
  EXISTING_MORTGAGE_OPTIONS,
  PROPERTY_OWNERSHIP_TYPES,
  PROPERTY_STATUS_OPTIONS,
  PROPERTY_SUBTYPES,
  PROPERTY_TYPES,
  computePropertyAgeYears,
} from './addLoanPropertyConstants';

const AddLoanPropertyForm = ({
  propertyData,
  onFieldChange,
  showTitleRegistrationMortgage,
  onToggleTitleRegistrationMortgage,
  ltvPercent,
  principalAmount,
  propertyDocuments,
  onAddPropertyDocument,
  onRemovePropertyDocument,
  onReplacePropertyDocument,
  onUpdatePropertyDocument,
}) => {
  const propertyAge = useMemo(
    () => computePropertyAgeYears(propertyData.constructionYear),
    [propertyData.constructionYear]
  );

  const field = (
    name,
    label,
    {
      required = false,
      type = 'text',
      placeholder = '',
      readOnly = false,
      children,
      colClass = 'col-12 col-md-6 col-lg-3',
    } = {}
  ) => (
    <div className={colClass} key={name}>
      <label className="form-label fw-medium">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      {children || (
        <input
          type={type}
          name={name}
          className={`form-control border-dark${readOnly ? ' bg-light' : ''}`}
          placeholder={placeholder}
          value={propertyData[name] ?? ''}
          onChange={onFieldChange}
          readOnly={readOnly}
        />
      )}
    </div>
  );

  return (
    <div className="add-loan-property-form">
      <h5 className="text-muted mt-3">Property details</h5>
      <div className="row g-3">
        {field('propertyType', 'Property Type', {
          required: true,
          children: (
            <select
              name="propertyType"
              className="form-select border-dark"
              value={propertyData.propertyType}
              onChange={onFieldChange}
            >
              <option value="">Select type</option>
              {PROPERTY_TYPES.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('propertySubtype', 'Property Subtype', {
          required: true,
          children: (
            <select
              name="propertySubtype"
              className="form-select border-dark"
              value={propertyData.propertySubtype}
              onChange={onFieldChange}
            >
              <option value="">Select subtype</option>
              {PROPERTY_SUBTYPES.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('ownershipType', 'Ownership Type', {
          children: (
            <select
              name="ownershipType"
              className="form-select border-dark"
              value={propertyData.ownershipType}
              onChange={onFieldChange}
            >
              <option value="">Select ownership</option>
              {PROPERTY_OWNERSHIP_TYPES.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('propertyStatus', 'Property Status', {
          children: (
            <select
              name="propertyStatus"
              className="form-select border-dark"
              value={propertyData.propertyStatus}
              onChange={onFieldChange}
            >
              <option value="">Select status</option>
              {PROPERTY_STATUS_OPTIONS.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('ownerName', 'Owner Name', {
          required: true,
          placeholder: 'Name as per ownership document',
        })}
        {field('buildingName', 'Property / Building Name', {
          placeholder: 'Building or society',
        })}
        {field('unitPlotNo', 'Flat / Unit / Plot No.', {
          placeholder: 'Enter unit number',
        })}
        {field('surveyGatCtsNo', 'Survey / Gat / CTS No.', {
          placeholder: 'Enter survey number',
        })}
        {field('propertyArea', 'Property Area', {
          placeholder: 'Enter area',
        })}
        {field('areaUnit', 'Area Unit', {
          children: (
            <select
              name="areaUnit"
              className="form-select border-dark"
              value={propertyData.areaUnit}
              onChange={onFieldChange}
            >
              {AREA_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          ),
        })}
        {field('constructionYear', 'Construction Year', {
          placeholder: 'YYYY',
        })}
        {field('propertyAgeDisplay', 'Property Age (years)', {
          readOnly: true,
          children: (
            <input
              type="text"
              className="form-control border-dark bg-light"
              value={propertyAge}
              placeholder="Auto calculated"
              readOnly
            />
          ),
        })}
        <div className="w-100" aria-hidden="true" />
        {field('addressLine', 'Full Address', {
          required: true,
          placeholder: 'Street, locality, village',
          colClass: 'col-12 col-lg-4',
        })}
        {field('city', 'City / Village', {
          required: true,
          placeholder: 'Enter city',
          colClass: 'col-12 col-sm-6 col-lg-2',
        })}
        {field('district', 'District', {
          placeholder: 'Enter district',
          colClass: 'col-12 col-sm-6 col-lg-2',
        })}
        {field('state', 'State', {
          placeholder: 'Enter state',
          colClass: 'col-12 col-sm-6 col-lg-2',
        })}
        {field('pincode', 'PIN Code', {
          placeholder: '6-digit PIN',
          colClass: 'col-12 col-sm-6 col-lg-2',
        })}
      </div>

      <h5 className="text-muted mt-3">Valuation &amp; existing mortgage</h5>
      <div className="row g-3 align-items-end">
        {field('marketValue', 'Market Value (₹)', {
          required: true,
          placeholder: 'Enter market value',
        })}
        {field('assessedValue', 'Assessed Value (₹)', {
          required: true,
          placeholder: 'Enter assessed value',
        })}
        {field('valuationDate', 'Valuation Date', {
          type: 'date',
        })}
        {field('valuerName', 'Valuer Name', {
          placeholder: 'Enter valuer name',
        })}
        {field('principalDisplay', 'Principal Amount (₹)', {
          readOnly: true,
          children: (
            <input
              type="text"
              className="form-control border-dark bg-light"
              value={principalAmount ? String(principalAmount) : ''}
              placeholder="From loan information"
              readOnly
            />
          ),
        })}
        {field('ltvDisplay', 'LTV (%)', {
          readOnly: true,
          children: (
            <input
              type="text"
              className="form-control border-dark bg-light"
              value={ltvPercent ? `${ltvPercent}%` : ''}
              placeholder="Auto calculated"
              readOnly
            />
          ),
        })}
        {field('existingMortgage', 'Existing Mortgage', {
          children: (
            <select
              name="existingMortgage"
              className="form-select border-dark"
              value={propertyData.existingMortgage || 'No'}
              onChange={onFieldChange}
            >
              {EXISTING_MORTGAGE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {propertyData.existingMortgage === 'Yes' ? (
          <>
            {field('mortgageLender', 'Existing Lender', {
              placeholder: 'Bank / lender',
              colClass: 'col-12 col-md-6 col-lg-3',
            })}
            {field('mortgageOutstanding', 'Outstanding Amount (₹)', {
              placeholder: 'Enter amount',
              colClass: 'col-12 col-md-6 col-lg-3',
            })}
          </>
        ) : null}
        <div className="col-12 col-md-6 col-lg-3">
          <div className="form-check mb-2 pb-1">
            <input
              type="checkbox"
              className="form-check-input border-dark"
              id="add-loan-show-property-title-reg"
              checked={showTitleRegistrationMortgage}
              onChange={(e) => onToggleTitleRegistrationMortgage(e.target.checked)}
            />
            <label className="form-check-label fw-medium" htmlFor="add-loan-show-property-title-reg">
              Title &amp; Lien Details (optional)
            </label>
          </div>
        </div>
      </div>

      {showTitleRegistrationMortgage ? (
        <>
          <h5 className="text-muted mt-3">Title, Registration &amp; Mortgage Lien</h5>
          <div className="row g-3 align-items-end">
            {field('registrationRef', 'Registration / Deed Ref.', {
              placeholder: 'Document reference number',
              colClass: 'col-12 col-md-6 col-lg-3',
            })}
            {field('registrationDate', 'Registration Date', {
              type: 'date',
              colClass: 'col-12 col-md-6 col-lg-3',
            })}
            {field('subRegistrar', 'Sub-Registrar Office', {
              placeholder: 'Enter office name',
              colClass: 'col-12 col-md-6 col-lg-3',
            })}
            {field('encumbranceNotes', 'Encumbrance / Notes', {
              placeholder: 'Lien, charge, or other notes',
              colClass: 'col-12 col-md-6 col-lg-3',
            })}
            <div className="w-100" aria-hidden="true" />
            {propertyData.existingMortgage !== 'Yes'
              ? field('mortgageLender', 'Existing Lender', {
                  placeholder: 'Bank / lender',
                  colClass: 'col-12 col-md-6 col-lg-3',
                })
              : null}
            {propertyData.existingMortgage !== 'Yes'
              ? field('mortgageOutstanding', 'Outstanding Amount (₹)', {
                  placeholder: 'Enter amount',
                  colClass: 'col-12 col-md-6 col-lg-3',
                })
              : null}
            {field('mortgageAccountNo', 'Loan / Account No.', {
              placeholder: 'Enter account number',
              colClass: 'col-12 col-md-6 col-lg-3',
            })}
            {field('mortgageNotes', 'Mortgage Notes', {
              placeholder: 'Additional mortgage information',
              colClass: 'col-12 col-md-6 col-lg-3',
            })}
          </div>
        </>
      ) : null}

      <ProfileDocumentsSection
        showProfile={false}
        documentsTitle="Property images & documents"
        documents={propertyDocuments}
        onAddDocument={onAddPropertyDocument}
        onRemoveDocument={onRemovePropertyDocument}
        onReplaceDocument={onReplacePropertyDocument}
        onUpdateDocument={onUpdatePropertyDocument}
        showDocumentLabels
        documentDetailsPlaceholder="Details"
        compactTiles
      />
    </div>
  );
};

export default AddLoanPropertyForm;