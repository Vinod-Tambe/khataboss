import React, { useState, useEffect, useRef, useCallback } from 'react';
import ProfileDocumentsSection from '../common/ProfileDocumentsSection';
import SignaturePad from '../common/SignaturePad';
import {
    appendOtherImagesToFormData,
    getNewDocumentUploads,
} from '../../utils/imageHelpers';
import '../../css/ProfileDocumentsSection.css';
import moment from 'moment';
import $ from 'jquery';
import 'daterangepicker';
import 'daterangepicker/daterangepicker.css';
import { toast } from 'react-hot-toast';
import { validatePincode, validatePan, validateAadhaar, validateGstin, validateIfsc, validateMobile, validatePhone } from '../../utils/validation';
import useFormNavigation from '../../hooks/useFormNavigation';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setSelectedUser } from '../../store/slices/userSlice';
import { getFirmsDropdown } from '../../api/firmApi';
import { createUser } from '../../api/userApi';
import { NOMINEE_RELATION_OPTIONS } from '../../constants/customerFormOptions';

const AddUser = () => {
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [currentStep, setCurrentStep] = useState(1);
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Form Navigation
    const formRef = useRef(null);
    useFormNavigation(formRef);

    // Previews
    const [photoPreview, setPhotoPreview] = useState(null);
    const [documents, setDocuments] = useState([]);

    const dateOfBirthRef = useRef(null);
    const [signaturePadKey, setSignaturePadKey] = useState(0);

    const [firms, setFirms] = useState([]);
    const [loading, setLoading] = useState(false);
    const { selectedFirmId, firms: reduxFirms } = useSelector((state) => state.firm);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            if (!mobile) setCurrentStep(1);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        // Fetch firms initially
        const fetchFirms = async () => {
            try {
                const firmRes = await getFirmsDropdown();
                setFirms(firmRes.data || []);
            } catch (error) {
                console.error("Error fetching firms:", error);
            }
        };

        fetchFirms();
    }, []);

    // Sync firm ID with Header selection
    useEffect(() => {
        if (selectedFirmId === 'all') {
            if (reduxFirms.length > 0) {
                setFormData(prev => ({ ...prev, firmId: reduxFirms[0].firm_id }));
            }
        } else {
            setFormData(prev => ({ ...prev, firmId: selectedFirmId }));
        }
    }, [selectedFirmId, reduxFirms]);

    const [formData, setFormData] = useState({
        firstName: '', lastName: '', fatherName: '', motherName: '', spouseName: '',
        mobileNo: '', phoneNo: '', whatsappNo: '', emailId: '', gender: 'Male', cast: '', maritalStatus: '',
        dateOfBirth: new Date().toISOString().split('T')[0], panNo: '', gstin: '', taxNo: '', adhaarNo: '',
        bankName: '', bankAccNo: '', ifscCode: '', occupation: '',
        nomineeName: '', nomineeRelation: '', nomineeMobile: '', nomineeAddress: '',
        shopName: '', officeAddress: '', permanentAddress: '', currentAddress: '',
        village: '', wardNumber: '', tehsil: '', city: '', country: '',
        pincode: '', state: '', otherInformation: '',
        photo: null,
        firmId: '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleProfileFile = (file) => {
        if (!file) return;
        setFormData(prev => ({ ...prev, photo: file }));
        setPhotoPreview(URL.createObjectURL(file));
    };

    const handleProfileRemove = () => {
        setFormData(prev => ({ ...prev, photo: null }));
        setPhotoPreview(null);
    };

    // Webcam handled inside ProfileDocumentsSection

    // ─── Signature Pad ────────────────────────────────────────────────────
    useEffect(() => {
        if (dateOfBirthRef.current) {
            $(dateOfBirthRef.current).daterangepicker({
                singleDatePicker: true,
                showDropdowns: true,
                autoUpdateInput: true,
                locale: {
                    format: 'DD-MM-YYYY'
                }
            }, (start) => {
                setFormData(prev => ({ ...prev, dateOfBirth: start.format('YYYY-MM-DD') }));
            });
        }
    }, []);

    const handleSignatureSave = useCallback((file) => {
        setDocuments((prev) => {
            const withoutOld = prev.filter((d) => d.label !== 'Signature');
            return [
                ...withoutOld,
                {
                    id: `sig-${Date.now()}`,
                    file,
                    preview: URL.createObjectURL(file),
                    label: 'Signature',
                    note: '',
                    isExisting: false,
                },
            ];
        });
        toast.success('Signature added to documents');
    }, []);

    const validateStep1 = () => {
        const requiredFields = ['firstName', 'lastName', 'mobileNo', 'gender'];
        for (const field of requiredFields) {
            if (!formData[field] || formData[field].toString().trim() === '') {
                const readableName = field.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase());
                toast.error(`${readableName} is required.`);
                return false;
            }
        }

        if (!formData.firmId) {
            toast.error('Firm Name is required.');
            return false;
        }

        if (formData.panNo && !validatePan(formData.panNo)) {
            toast.error('Invalid PAN Number. Format: ABCDE1234F');
            return false;
        }

        if (formData.mobileNo && !validateMobile(formData.mobileNo)) {
            toast.error('Invalid Mobile Number. It should be 10 digits starting with 6-9.');
            return false;
        }

        if (formData.phoneNo && !validatePhone(formData.phoneNo)) {
            toast.error('Invalid Phone Number. It should be 10-12 digits.');
            return false;
        }

        if (formData.whatsappNo && !validateMobile(formData.whatsappNo)) {
            toast.error('Invalid WhatsApp Number. It should be 10 digits starting with 6-9.');
            return false;
        }

        if (formData.gstin && !validateGstin(formData.gstin)) {
            toast.error('Invalid GSTIN. It should be a 15-character alphanumeric code.');
            return false;
        }

        if (formData.adhaarNo && !validateAadhaar(formData.adhaarNo)) {
            toast.error('Invalid Aadhaar Number. It should be 12 digits and not start with 0 or 1.');
            return false;
        }

        if (formData.taxNo && formData.taxNo.length < 5) {
            toast.error('Tax No should be at least 5 characters.');
            return false;
        }

        return true;
    };

    const nextStep = () => {
        if (validateStep1()) {
            if (currentStep < 2) setCurrentStep(currentStep + 1);
        }
    };
    const prevStep = () => { if (currentStep > 1) setCurrentStep(currentStep - 1); };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateStep1()) return;

        if (formData.pincode && !validatePincode(formData.pincode)) {
            toast.error('Invalid Pincode. It should be 6 digits and not start with 0.');
            return;
        }

        if (formData.ifscCode && !validateIfsc(formData.ifscCode)) {
            toast.error('Invalid IFSC Code. Format: ABCD0123456 (11 characters).');
            return;
        }

        setLoading(true);
        try {
            const data = new FormData();

            // Map frontend fields to original database column names
            const mapping = {
                firmId: 'user_firm_id',
                firstName: 'user_first_name',
                lastName: 'user_last_name',
                fatherName: 'user_father_name',
                motherName: 'user_mother_name',
                spouseName: 'user_spouse_name',
                mobileNo: 'user_mobile_no',
                phoneNo: 'user_phone_no',
                whatsappNo: 'user_whatsapp_no',
                emailId: 'user_email_id',
                gender: 'user_gender',
                cast: 'user_cast',
                maritalStatus: 'user_marital_status',
                occupation: 'user_occupation',
                dateOfBirth: 'user_birth_date',
                gstin: 'user_gstin',
                taxNo: 'user_tax_no',
                panNo: 'user_pan_no',
                adhaarNo: 'user_adhaar_no',
                bankName: 'user_bank_name',
                bankAccNo: 'user_bank_acc_no',
                ifscCode: 'user_ifsc_code',
                permanentAddress: 'user_per_address',
                currentAddress: 'user_curr_address',
                village: 'user_village',
                wardNumber: 'user_ward_no',
                tehsil: 'user_tehsil',
                city: 'user_city',
                state: 'user_state',
                country: 'user_country',
                pincode: 'user_pincode',
                otherInformation: 'user_other_info',
                nomineeName: 'user_nominee_name',
                nomineeRelation: 'user_nominee_relation',
                nomineeMobile: 'user_nominee_mobile',
                nomineeAddress: 'user_nominee_address',
            };

            Object.keys(formData).forEach(key => {
                if (mapping[key] && formData[key] !== null && !(formData[key] instanceof File)) {
                    data.append(mapping[key], formData[key]);
                }
            });

            // Append files
            if (formData.photo) data.append('photo', formData.photo);
            appendOtherImagesToFormData(data, getNewDocumentUploads(documents));

            const result = await createUser(data);
            toast.success(result.message || 'Customer information submitted successfully!');

            if (result.data) {
                dispatch(setSelectedUser(result.data));
                navigate('/user/home');
                return;
            }

            // Reset form (fallback if no data returned)
            setFormData({
                firstName: '', lastName: '', fatherName: '', motherName: '', spouseName: '',
                mobileNo: '', phoneNo: '', whatsappNo: '', emailId: '', gender: 'Male', cast: '', maritalStatus: '',
                dateOfBirth: new Date().toISOString().split('T')[0], panNo: '', gstin: '', taxNo: '', adhaarNo: '',
                bankName: '', bankAccNo: '', ifscCode: '',
                shopName: '', officeAddress: '', permanentAddress: '', currentAddress: '',
                village: '', wardNumber: '', tehsil: '', city: '', country: '',
                pincode: '', state: '', otherInformation: '',
                photo: null,
                firmId: selectedFirmId === 'all' ? (reduxFirms[0]?.firm_id || '') : selectedFirmId,
            });
            setPhotoPreview(null);
            setDocuments([]);
            setSignaturePadKey((k) => k + 1);
            if (isMobile) setCurrentStep(1);

        } catch (error) {
            toast.error(error.message || 'Error creating customer');
        } finally {
            setLoading(false);
        }
    };

    // ─── STEP 1 ─────────────────────────────────────────────────────────────
    const renderStep1 = () => (
        <>
            <h5 className="mb-2">Personal Details</h5>
            <div className="row g-3">
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">First Name <span className="text-danger">*</span></label>
                    <input type="text" placeholder='Enter your good name' name="firstName" className="form-control border-dark border-dark" required value={formData.firstName} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Last Name <span className="text-danger">*</span></label>
                    <input type="text" name="lastName" placeholder='Enter your last name' className="form-control border-dark border-dark" required value={formData.lastName} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Father Name</label>
                    <input type="text" name="fatherName" placeholder='Enter your father name' className="form-control border-dark" value={formData.fatherName} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Mother Name</label>
                    <input type="text" name="motherName" placeholder='Enter your mother name' className="form-control border-dark" value={formData.motherName} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Spouse Name</label>
                    <input type="text" name="spouseName" placeholder='Enter spouse name' className="form-control border-dark" value={formData.spouseName} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Firm Name <span className="text-danger">*</span></label>
                    <select name="firmId" className="form-select border-dark" required value={formData.firmId} onChange={handleChange}>
                        <option value="">Select Firm</option>
                        {firms.map(firm => (
                            <option key={firm.firm_id} value={firm.firm_id}>
                                {firm.firm_name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Mobile No <span className="text-danger">*</span></label>
                    <input type="tel" name="mobileNo" placeholder='Enter mobile no' className="form-control border-dark" required value={formData.mobileNo} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Phone No</label>
                    <input type="tel" name="phoneNo" placeholder='Enter phone no' className="form-control border-dark" value={formData.phoneNo} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">WhatsApp No</label>
                    <input type="tel" name="whatsappNo" placeholder='Enter WhatsApp no' className="form-control border-dark" value={formData.whatsappNo} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Email Id</label>
                    <input type="email" name="emailId" placeholder='Enter your email Id.' className="form-control border-dark" value={formData.emailId} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Gender <span className="text-danger">*</span></label>
                    <select name="gender" className="form-select border-dark" required value={formData.gender} onChange={handleChange}>
                        <option value="" disabled>Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Cast</label>
                    <input type="text" name="cast" placeholder='Enter your cast' className="form-control border-dark" value={formData.cast} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Marital Status</label>
                    <select name="maritalStatus" className="form-select border-dark" value={formData.maritalStatus} onChange={handleChange}>
                        <option value="" disabled>Select</option>
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="Divorced">Divorced</option>
                        <option value="Widowed">Widowed</option>
                    </select>
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Occupation</label>
                    <input type="text" name="occupation" className="form-control border-dark" placeholder='Enter your occupation' value={formData.occupation} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Date Of Birth</label>
                    <input
                        type="text"
                        name="dateOfBirth"
                        ref={dateOfBirthRef}
                        className="form-control border-dark"
                        defaultValue={moment(formData.dateOfBirth).format('DD-MM-YYYY')}
                    />
                </div>

                {/* Identification */}
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">GSTIN</label>
                    <input type="text" name="gstin" placeholder='GSTIN' className="form-control border-dark" value={formData.gstin} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">TAX No.</label>
                    <input type="text" name="taxNo" placeholder='Enter your TAX no.' className="form-control border-dark" value={formData.taxNo} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">PAN No.</label>
                    <input type="text" name="panNo" placeholder='Enter your PAN no.' className="form-control border-dark" value={formData.panNo} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Aadhaar No.</label>
                    <input type="text" name="adhaarNo" placeholder='Enter your adhaar no.' className="form-control border-dark" value={formData.adhaarNo} onChange={handleChange} />
                </div>
            </div>

            {/* Document Upload — compact row + other images below */}
            <ProfileDocumentsSection
                compactTiles
                documentDetailsPlaceholder="Details"
                profilePreview={photoPreview}
                onProfileFile={handleProfileFile}
                onProfileRemove={handleProfileRemove}
                documents={documents}
                onAddDocument={(doc) => setDocuments((prev) => [...prev, doc])}
                onRemoveDocument={(index) => setDocuments((prev) => prev.filter((_, i) => i !== index))}
                onReplaceDocument={(index, file) =>
                    setDocuments((prev) =>
                        prev.map((doc, i) =>
                            i === index
                                ? {
                                      ...doc,
                                      file,
                                      preview: URL.createObjectURL(file),
                                      isExisting: false,
                                      path: null,
                                  }
                                : doc
                        )
                    )
                }
                onUpdateDocument={(index, patch) =>
                    setDocuments((prev) =>
                        prev.map((doc, i) => (i === index ? { ...doc, ...patch } : doc))
                    )
                }
            />
        </>
    );

    // ─── STEP 2 ─────────────────────────────────────────────────────────────
    const renderStep2 = () => (
        <>
            <h5 className="mb-3">Additional Details</h5>
            <div className="row g-3">
                <div className="col-12 col-md-6 col-lg-6">
                    <label className="form-label">Permanent Address</label>
                    <textarea name="permanentAddress" placeholder='enter your permanent address' className="form-control border-dark" rows={isMobile ? 2 : 2} value={formData.permanentAddress} onChange={handleChange} />
                </div>

                <div className="col-12 col-md-6 col-lg-6">
                    <label className="form-label">Current Address</label>
                    <textarea name="currentAddress" placeholder='Enter your present address' className="form-control border-dark" rows={isMobile ? 2 : 2} value={formData.currentAddress} onChange={handleChange} />
                </div>

                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Village</label>
                    <input type="text" name="village" placeholder='Enter your village' className="form-control border-dark" value={formData.village} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Ward No</label>
                    <input type="text" name="wardNumber" placeholder='Enter your ward no.' className="form-control border-dark" value={formData.wardNumber} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Tehsil</label>
                    <input type="text" name="tehsil" placeholder='Enter your tehsil' className="form-control border-dark" value={formData.tehsil} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">City</label>
                    <input type="text" name="city" placeholder='Enter your city' className="form-control border-dark" value={formData.city} onChange={handleChange} />
                </div>

                <div className="col-12 col-md-6 col-lg-4">
                    <label className="form-label">Country</label>
                    <input type="text" name="country" placeholder='Enter your country' className="form-control border-dark" value={formData.country} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-4">
                    <label className="form-label">Pincode</label>
                    <input type="text" name="pincode" placeholder='Enter your pincode' className="form-control border-dark" value={formData.pincode} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-4">
                    <label className="form-label">State</label>
                    <input type="text" name="state" placeholder='Enter your state' className="form-control border-dark" value={formData.state} onChange={handleChange} />
                </div>

                <div className="col-12 col-md-6 col-lg-4">
                    <label className="form-label">Bank Name</label>
                    <input type="text" name="bankName" placeholder='Enter your bank name' className="form-control border-dark" value={formData.bankName} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-4">
                    <label className="form-label">Bank A/c No</label>
                    <input type="text" name="bankAccNo" placeholder='Enter your bank account no' className="form-control border-dark" value={formData.bankAccNo} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-4">
                    <label className="form-label">IFSC Code</label>
                    <input type="text" name="ifscCode" placeholder='Enter IFSC code' className="form-control border-dark" value={formData.ifscCode} onChange={handleChange} />
                </div>
            </div>

            <h5 className="mb-3 mt-4">Nominee Details</h5>
            <div className="row g-3">
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Nominee Name</label>
                    <input type="text" name="nomineeName" placeholder='Enter nominee name' className="form-control border-dark" value={formData.nomineeName} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Relation</label>
                    <select name="nomineeRelation" className="form-select border-dark" value={formData.nomineeRelation} onChange={handleChange}>
                        <option value="">Select relation</option>
                        {NOMINEE_RELATION_OPTIONS.map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </select>
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Nominee Mobile</label>
                    <input type="tel" name="nomineeMobile" placeholder='Enter nominee mobile no' className="form-control border-dark" value={formData.nomineeMobile} onChange={handleChange} />
                </div>
                <div className="col-12 col-md-6 col-lg-3">
                    <label className="form-label">Nominee Address</label>
                    <input type="text" name="nomineeAddress" placeholder='Enter nominee address' className="form-control border-dark" value={formData.nomineeAddress} onChange={handleChange} />
                </div>
            </div>

            <div className="row g-3 mt-1">
                <div className="col-12 col-md-6">
                    <label className="form-label">Other Information</label>
                    <textarea
                        name="otherInformation"
                        placeholder='Enter other information'
                        className="form-control border-dark"
                        rows={isMobile ? 3 : 4}
                        value={formData.otherInformation}
                        onChange={handleChange}
                    />
                </div>

                <div className="col-12 col-md-6">
                    <label className="form-label">Signature</label><br />
                    <SignaturePad
                        key={signaturePadKey}
                        width={isMobile ? 380 : 480}
                        height={105}
                        onSave={handleSignatureSave}
                    />
                </div>
            </div>
        </>
    );

    const handleBack = () => {
        navigate('/user/grid');
    };

    const renderFormTopBar = (title) => (
        <div className="d-flex align-items-center gap-2 mb-3 mb-md-4">
            <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={handleBack}
                aria-label="Back to customer list"
            >
                <i className="bi bi-arrow-left me-1" aria-hidden="true" />
                Back
            </button>
            <h4 className="card-title fw-bold mb-0 flex-grow-1 text-center text-md-start">{title}</h4>
        </div>
    );

    const renderContent = () => {
        if (!isMobile) {
            return (
                <div className="card p-4 shadow-sm">
                    {renderFormTopBar('Add New Customer')}
                    {renderStep1()}
                    <hr className="my-3" />
                    {renderStep2()}
                    <div className="d-grid gap-2 col-12 mx-auto mt-5">
                        <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                            {loading ? 'SUBMITTING...' : 'SUBMIT'} <i className="bi bi-check-circle ms-2"></i>
                        </button>
                    </div>
                </div>
            );
        }

        return (
            <div className="card p-3 shadow-sm">
                {renderFormTopBar('Add New Customer')}
                <h5 className="text-center mb-4">Step {currentStep} of 2</h5>

                {currentStep === 1 && renderStep1()}
                {currentStep === 2 && renderStep2()}

                <div className="d-flex justify-content-between mt-4 gap-2">
                    {currentStep > 1 && (
                        <button
                            type="button"
                            className="btn btn-outline-secondary flex-grow-1"
                            onClick={prevStep}
                        >
                            <i className="bi bi-arrow-left me-2"></i> Previous
                        </button>
                    )}
                    {currentStep === 1 ? (
                        <button
                            type="button"
                            className="btn btn-primary flex-grow-1 ms-auto"
                            onClick={nextStep}
                        >
                            Continue <i className="bi bi-arrow-right ms-2"></i>
                        </button>
                    ) : (
                        <button
                            type="submit"
                            className="btn btn-success flex-grow-1 ms-auto"
                            disabled={loading}
                        >
                            {loading ? 'SUBMITTING...' : 'SUBMIT'} <i className="bi bi-check-circle ms-2"></i>
                        </button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="">
            <form ref={formRef} onSubmit={handleSubmit}>
                {renderContent()}
            </form>
        </div>
    );
};

export default AddUser;