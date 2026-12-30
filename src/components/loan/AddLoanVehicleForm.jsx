import React from 'react';
import ProfileDocumentsSection from '../common/ProfileDocumentsSection';
import {
  VEHICLE_BRANDS,
  VEHICLE_CATEGORIES,
  VEHICLE_CONDITIONS,
  VEHICLE_FUEL_TYPES,
  VEHICLE_TYPES,
  VEHICLE_USAGE_OPTIONS,
  buildVehicleYearOptions,
} from './addLoanVehicleConstants';

const yearOptions = buildVehicleYearOptions();

const AddLoanVehicleForm = ({
  vehicleData,
  onFieldChange,
  showRegistrationInsurance,
  onToggleRegistrationInsurance,
  ltvPercent,
  vehicleDocuments,
  onAddVehicleDocument,
  onRemoveVehicleDocument,
  onReplaceVehicleDocument,
  onUpdateVehicleDocument,
}) => {
  const field = (name, label, { required = false, type = 'text', placeholder = '', readOnly = false, children } = {}) => (
    <div className="col-12 col-md-6 col-lg-3" key={name}>
      <label className="form-label fw-medium">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      {children || (
        <input
          type={type}
          name={name}
          className="form-control border-dark"
          placeholder={placeholder}
          value={vehicleData[name] ?? ''}
          onChange={onFieldChange}
          readOnly={readOnly}
        />
      )}
    </div>
  );

  return (
    <div className="add-loan-vehicle-form">
      <h5 className="text-muted mt-3">Vehicle Information</h5>
      <div className="row g-3">
        {field('category', 'Vehicle Category', {
          required: true,
          children: (
            <select
              name="category"
              className="form-select border-dark"
              value={vehicleData.category}
              onChange={onFieldChange}
            >
              <option value="">Select category</option>
              {VEHICLE_CATEGORIES.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('vehicleType', 'Vehicle Type', {
          required: true,
          children: (
            <select
              name="vehicleType"
              className="form-select border-dark"
              value={vehicleData.vehicleType}
              onChange={onFieldChange}
            >
              <option value="">Select type</option>
              {VEHICLE_TYPES.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('condition', 'Condition', {
          required: true,
          children: (
            <select
              name="condition"
              className="form-select border-dark"
              value={vehicleData.condition}
              onChange={onFieldChange}
            >
              {VEHICLE_CONDITIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('vehicleUsage', 'Vehicle Usage', {
          required: true,
          children: (
            <select
              name="vehicleUsage"
              className="form-select border-dark"
              value={vehicleData.vehicleUsage}
              onChange={onFieldChange}
            >
              {VEHICLE_USAGE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('brand', 'Brand', {
          required: true,
          children: (
            <select
              name="brand"
              className="form-select border-dark"
              value={vehicleData.brand}
              onChange={onFieldChange}
            >
              <option value="">Select brand</option>
              {VEHICLE_BRANDS.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('model', 'Model', {
          required: true,
          placeholder: 'Select model',
          children: (
            <input
              type="text"
              name="model"
              className="form-control border-dark"
              placeholder="Enter model"
              value={vehicleData.model}
              onChange={onFieldChange}
              list="add-loan-vehicle-models"
            />
          ),
        })}
        <datalist id="add-loan-vehicle-models">
          <option value="Swift" />
          <option value="Baleno" />
          <option value="i20" />
          <option value="Creta" />
          <option value="Nexon" />
          <option value="Activa" />
          <option value="Splendor" />
        </datalist>
        {field('variant', 'Variant', { placeholder: 'Enter variant' })}
        {field('manufacturingYear', 'Manufacturing Year', {
          required: true,
          children: (
            <select
              name="manufacturingYear"
              className="form-select border-dark"
              value={vehicleData.manufacturingYear}
              onChange={onFieldChange}
            >
              <option value="">Select year</option>
              {yearOptions.filter(Boolean).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          ),
        })}
        {field('registrationNo', 'Registration No.', {
          required: true,
          placeholder: 'MH 12 AB 1234',
        })}
        {field('chassisNo', 'Chassis No.', { placeholder: 'Enter chassis no.' })}
        {field('engineNo', 'Engine No.', { placeholder: 'Enter engine no.' })}
        {field('fuelType', 'Fuel Type', {
          required: true,
          children: (
            <select
              name="fuelType"
              className="form-select border-dark"
              value={vehicleData.fuelType}
              onChange={onFieldChange}
            >
              <option value="">Select fuel</option>
              {VEHICLE_FUEL_TYPES.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ),
        })}
        {field('kmDriven', 'KM Driven', { placeholder: 'Enter kilometres' })}
        {field('colour', 'Colour', { placeholder: 'Enter colour' })}
        {field('ownerCount', 'Owner Count', { placeholder: 'Enter count' })}
        {field('rcExpiryDate', 'RC Expiry Date', { placeholder: 'DD/MM/YYYY' })}
      </div>

      <div className="row g-3 align-items-end">
        {field('marketValue', 'Market Value', {
          required: true,
          placeholder: '₹ Enter value',
        })}
        {field('assessedValue', 'Assessed Value', {
          required: true,
          placeholder: '₹ Enter value',
        })}
        {field('ltvDisplay', 'LTV (%)', {
          readOnly: true,
          placeholder: 'Auto calculated',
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
        <div className="col-12 col-md-6 col-lg-3">
          <div className="form-check mb-2 pb-1">
            <input
              type="checkbox"
              className="form-check-input border-dark"
              id="add-loan-show-reg-ins"
              checked={showRegistrationInsurance}
              onChange={(e) => onToggleRegistrationInsurance(e.target.checked)}
            />
            <label className="form-check-label fw-medium" htmlFor="add-loan-show-reg-ins">
              Registration &amp; Insurance (optional)
            </label>
          </div>
        </div>
      </div>

      <ProfileDocumentsSection
        showProfile={false}
        documentsTitle="Vehicle images & documents"
        documents={vehicleDocuments}
        onAddDocument={onAddVehicleDocument}
        onRemoveDocument={onRemoveVehicleDocument}
        onReplaceDocument={onReplaceVehicleDocument}
        onUpdateDocument={onUpdateVehicleDocument}
        showDocumentLabels
        documentDetailsPlaceholder="Details"
        compactTiles
      />

      {showRegistrationInsurance ? (
        <>
          <h5 className="text-muted mt-3">Registration &amp; Insurance</h5>
          <div className="row g-3">
            {field('registrationDate', 'Registration Date', {
              placeholder: 'DD/MM/YYYY',
            })}
            {field('rtoOffice', 'RTO Office', { placeholder: 'Enter RTO Office' })}
            {field('insuranceCompany', 'Insurance Company', {
              placeholder: 'Enter Insurance Company',
            })}
            {field('policyNumber', 'Policy Number', { placeholder: 'Enter Policy Number' })}
            {field('insuranceExpiry', 'Insurance Expiry', { placeholder: 'DD/MM/YYYY' })}
            {field('fitnessExpiry', 'Fitness Expiry', { placeholder: 'DD/MM/YYYY' })}
            {field('permitExpiry', 'Permit Expiry', { placeholder: 'DD/MM/YYYY' })}
            {field('pucExpiry', 'PUC Expiry', { placeholder: 'DD/MM/YYYY' })}
          </div>
        </>
      ) : null}
    </div>
  );
};

export default AddLoanVehicleForm;