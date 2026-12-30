import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import moment from 'moment';
import $ from 'jquery';
import 'daterangepicker';
import 'daterangepicker/daterangepicker.css';
import { toast } from 'react-hot-toast';
import { getFirmsDropdown } from '../../api/firmApi';
import { getAccountsDropdown } from '../../api/accountApi';
import { addGirvi, getGirviById, uploadItemImage, buildItemImageFormData } from '../../api/girviApi';
import { buildLoanInfoPath } from '../../utils/loanInfoRoute';
import { getPurities } from '../../api/purityApi';
import { getRates } from '../../api/rateApi';
import useFormNavigation from '../../hooks/useFormNavigation';
import { validateUploadFile } from '../../utils/fileUpload';
import { getNewDocumentUploads } from '../../utils/imageHelpers';
import ImageUploadSquare from '../common/ImageUploadSquare';
import '../../css/ProfileDocumentsSection.css';
import {
  calculateFirstMonthInterest,
  calculateNetLoanDisbursement,
  LOAN_DISBURSEMENT_FIELDS,
} from '../../utils/loanInterest';
import FormUniqueCodeBadge from '../common/FormUniqueCodeBadge';
import { getCustomerFirmId } from '../../utils/customerFormatters';
import { FiLayers, FiUser, FiTruck, FiHome } from 'react-icons/fi';
import AddLoanVehicleForm from './AddLoanVehicleForm';
import AddLoanPropertyForm from './AddLoanPropertyForm';
import {
  getEmptyVehicleData,
  validateVehicleCollateral,
  serializeVehicleOtherInfo,
} from './addLoanVehicleConstants';
import {
  getEmptyPropertyData,
  validatePropertyCollateral,
  serializePropertyOtherInfo,
} from './addLoanPropertyConstants';

/** UI tabs only; API still accepts girv_type secured | unsecured */
const ADD_LOAN_PRODUCTS = [
  { key: 'metal', label: 'Jewellery', girv_type: 'secured', Icon: FiLayers, tone: 'jewellery' },
  { key: 'personal', label: 'Personal', girv_type: 'unsecured', Icon: FiUser, tone: 'personal' },
  { key: 'vehicle', label: 'Vehicle', girv_type: 'secured', Icon: FiTruck, tone: 'vehicle' },
  { key: 'property', label: 'Property', girv_type: 'secured', Icon: FiHome, tone: 'property' },
];

const AddLoan = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [firms, setFirms] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [dynamicPurities, setDynamicPurities] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [firmRates, setFirmRates] = useState([]);
  const { selectedFirmId, firms: reduxFirms } = useSelector((state) => state.firm);
  const { selectedUser } = useSelector((state) => state.user);

  const getEmptyItem = () => ({
    st_metal_type: 'GOLD',
    st_item_name: '',
    st_quantity: '',
    st_gs_weight: '',
    st_gs_type: 'GM',
    st_nt_weight: '',
    st_nt_type: 'GM',
    st_purity: '',
    st_rate: '',
    st_fine_weight: '',
    st_valuation: '',
    itemImage: null,
    imageName: '',
  });

  const [loanProduct, setLoanProduct] = useState('metal');
  const [vehicleData, setVehicleData] = useState(getEmptyVehicleData);
  const [showVehicleRegistrationInsurance, setShowVehicleRegistrationInsurance] = useState(false);
  const [vehicleDocuments, setVehicleDocuments] = useState([]);
  const [propertyData, setPropertyData] = useState(getEmptyPropertyData);
  const [showPropertyTitleRegistration, setShowPropertyTitleRegistration] = useState(false);
  const [propertyDocuments, setPropertyDocuments] = useState([]);

  const [formData, setFormData] = useState({
    girv_type: 'secured',
    girv_prin_amt: '',
    girv_start_date: moment().format('YYYY-MM-DD'),
    girv_interest_method: 'simple',
    girv_compound_freq: 'monthly',
    girv_roi_type: 'monthly',
    girv_packet_no: '',
    girv_locker_no: '',
    girv_process_per: '',
    girv_process_amt: '',
    girv_charge_per: '',
    girv_charge_amt: '',
    girv_roi: '',

    girv_other_info: '',
    girv_first_int: false,
    girv_first_int_cr_acc_id: '',
    girv_first_int_dr_acc_id: '',
    items: [getEmptyItem()],

    girv_cash_acc_id: '',
    girv_cash_amt: '',
    girv_cash_info: '',

    girv_bank_acc_id: '',
    girv_bank_amt: '',
    girv_bank_info: '',

    girv_online_acc_id: '',
    girv_online_amt: '',
    girv_online_info: '',

    girv_card_acc_id: '',
    girv_card_amt: '',
    girv_card_info: '',

    girv_pay_info: '',
  });

  const firstMonthPreview = useMemo(
    () =>
      calculateFirstMonthInterest(
        formData.girv_prin_amt,
        formData.girv_roi,
        formData.girv_interest_method,
        formData.girv_compound_freq,
        formData.girv_roi_type
      ),
    [
      formData.girv_prin_amt,
      formData.girv_roi,
      formData.girv_interest_method,
      formData.girv_compound_freq,
      formData.girv_roi_type,
    ]
  );

  const girv_start_dateRef = useRef(null);

  // Form Navigation
  const formRef = useRef(null);
  useFormNavigation(formRef);



  useEffect(() => {
    if (girv_start_dateRef.current) {
      $(girv_start_dateRef.current).daterangepicker({
        singleDatePicker: true,
        showDropdowns: true,
        autoUpdateInput: true,
        startDate: moment(),
        endDate: moment(),
        locale: {
          format: 'DD-MM-YYYY'
        }
      }, (start) => {
        setFormData(prev => ({ ...prev, girv_start_date: start.format('YYYY-MM-DD') }));
      });
    }

    const fetchFirms = async () => {
      try {
        const firmRes = await getFirmsDropdown();
        const firmData = firmRes.data || firmRes || [];
        setFirms(Array.isArray(firmData) ? firmData : []);
      } catch (error) {
        console.error("Error fetching firms:", error);
      }
    };

    const fetchPuritiesAndRates = async () => {
      try {
        const purityRes = await getPurities();
        setDynamicPurities(purityRes.data || []);
      } catch (error) {
        console.error("Error fetching purities:", error);
      }
    };

    fetchFirms();
    fetchPuritiesAndRates();

    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const customerFirmId = getCustomerFirmId(selectedUser);
  const firmLocked = Boolean(customerFirmId);

  // Customer's firm wins; otherwise follow header firm.
  useEffect(() => {
    const locked = getCustomerFirmId(selectedUser);
    if (locked) {
      setFormData((prev) =>
        String(prev.girv_firm_id) === String(locked) ? prev : { ...prev, girv_firm_id: locked }
      );
      return;
    }
    if (selectedFirmId === 'all') {
      if (reduxFirms.length > 0 && !formData.girv_firm_id) {
        setFormData((prev) => ({ ...prev, girv_firm_id: reduxFirms[0].firm_id }));
      }
      return;
    }
    if (selectedFirmId && String(selectedFirmId) !== String(formData.girv_firm_id)) {
      setFormData((prev) => ({ ...prev, girv_firm_id: selectedFirmId }));
    }
  }, [selectedUser, selectedFirmId, reduxFirms, formData.girv_firm_id]);

  // Fetch accounts when firm changes
  useEffect(() => {
    const fetchAccounts = async () => {
      if (!formData.girv_firm_id) return;
      try {
        const accRes = await getAccountsDropdown(formData.girv_firm_id);
        const accData = accRes.data || accRes || [];
        setAccounts(Array.isArray(accData) ? accData : []);
      } catch (error) {
        console.error("Error fetching accounts:", error);
      }
    };

    const fetchRatesForFirm = async () => {
      if (!formData.girv_firm_id) return;
      try {
        const ratesRes = await getRates(formData.girv_firm_id);
        setFirmRates(ratesRes.data || []);
      } catch (error) {
        console.error("Error fetching rates:", error);
      }
    };

    fetchAccounts();
    fetchRatesForFirm();
  }, [formData.girv_firm_id]);

  // Auto-select default accounts when accounts list is loaded
  useEffect(() => {
    if (accounts.length > 0) {
      setFormData(prev => {
        const updates = {};
        if (!prev.girv_cash_acc_id) {
          const cashAcc = accounts.find(a => a.acc_name === "Cash In Hand");
          if (cashAcc) updates.girv_cash_acc_id = cashAcc.acc_id;
        }
        if (!prev.girv_bank_acc_id) {
          const bankAcc = accounts.find(a => a.acc_name === "Bank Account");
          if (bankAcc) updates.girv_bank_acc_id = bankAcc.acc_id;
        }
        if (!prev.girv_online_acc_id) {
          const onlineAcc = accounts.find(a => a.acc_name === "Online Account");
          if (onlineAcc) updates.girv_online_acc_id = onlineAcc.acc_id;
        }
        if (!prev.girv_card_acc_id) {
          const cardAcc = accounts.find(a => a.acc_name === "Card Account");
          if (cardAcc) updates.girv_card_acc_id = cardAcc.acc_id;
        }
        if (!prev.girv_first_int_dr_acc_id) {
          const cashAcc = accounts.find(a => a.acc_name === "Cash In Hand");
          if (cashAcc) updates.girv_first_int_dr_acc_id = cashAcc.acc_id;
        }
        return Object.keys(updates).length > 0 ? { ...prev, ...updates } : prev;
      });
    }
  }, [accounts]);

  // Initial load default purity hook
  useEffect(() => {
    if (dynamicPurities.length > 0 && formData.items.length > 0) {
      setFormData(prev => {
        let updated = false;
        const newItems = prev.items.map(item => {
          let updatedItem = { ...item };
          let changed = false;

          if (!updatedItem.st_purity) {
            const firstPurity = dynamicPurities.find(p => p.purity_metal.toUpperCase() === updatedItem.st_metal_type.toUpperCase());
            if (firstPurity) {
              updatedItem.st_purity = firstPurity.purity_value.toString();
              changed = true;
            }
          }

          if (updatedItem.st_purity && !updatedItem.st_rate && firmRates.length > 0) {
            const matchingPurity = dynamicPurities.find(
              p => parseFloat(p.purity_value) === parseFloat(updatedItem.st_purity) &&
                p.purity_metal?.toUpperCase() === updatedItem.st_metal_type?.toUpperCase()
            );
            if (matchingPurity) {
              const matchingRate = firmRates.find(r =>
                r.rate_metal?.toUpperCase() === updatedItem.st_metal_type?.toUpperCase() &&
                r.rate_purity?.trim().toUpperCase() === matchingPurity.purity_name?.trim().toUpperCase()
              );
              if (matchingRate) {
                updatedItem.st_rate = matchingRate.rate_amount;

                const ntWeight = parseFloat(updatedItem.st_nt_weight) || 0;
                const rate = parseFloat(updatedItem.st_rate) || 0;
                const multiplier = updatedItem.st_nt_type === 'KG' ? 1000 : 1;
                if (ntWeight > 0 && rate > 0) {
                  updatedItem.st_valuation = (ntWeight * multiplier * rate).toFixed(2);
                }

                changed = true;
              }
            }
          }

          if (changed) {
            updated = true;
            return updatedItem;
          }
          return item;
        });
        return updated ? { ...prev, items: newItems } : prev;
      });
    }
  }, [dynamicPurities, firmRates, formData.items.length]);

  const isSecuredFlow = formData.girv_type === 'secured';
  const isVehicleProduct = loanProduct === 'vehicle';
  const isPropertyProduct = loanProduct === 'property';
  const totalSteps = isSecuredFlow ? 3 : 2;

  const vehicleLtvPercent = useMemo(() => {
    const assessed = parseFloat(vehicleData.assessedValue) || 0;
    const principal = parseFloat(formData.girv_prin_amt) || 0;
    if (assessed <= 0 || principal <= 0) return '';
    return ((principal / assessed) * 100).toFixed(2);
  }, [vehicleData.assessedValue, formData.girv_prin_amt]);

  const propertyLtvPercent = useMemo(() => {
    const assessed = parseFloat(propertyData.assessedValue) || 0;
    const principal = parseFloat(formData.girv_prin_amt) || 0;
    if (assessed <= 0 || principal <= 0) return '';
    return ((principal / assessed) * 100).toFixed(2);
  }, [propertyData.assessedValue, formData.girv_prin_amt]);

  const clearDocumentPreviews = (docs) => {
    docs.forEach((doc) => {
      if (doc.preview?.startsWith('blob:')) URL.revokeObjectURL(doc.preview);
    });
  };

  const selectLoanProduct = (productKey) => {
    const product = ADD_LOAN_PRODUCTS.find((p) => p.key === productKey);
    if (!product) return;
    setLoanProduct(product.key);
    setFormData((prev) => ({ ...prev, girv_type: product.girv_type }));
    if (product.key !== 'vehicle') {
      setVehicleData(getEmptyVehicleData());
      setShowVehicleRegistrationInsurance(false);
      setVehicleDocuments((prev) => {
        clearDocumentPreviews(prev);
        return [];
      });
    }
    if (product.key !== 'property') {
      setPropertyData(getEmptyPropertyData());
      setShowPropertyTitleRegistration(false);
      setPropertyDocuments((prev) => {
        clearDocumentPreviews(prev);
        return [];
      });
    }
    if (product.key === 'vehicle') {
      setVehicleData(getEmptyVehicleData());
      setShowVehicleRegistrationInsurance(false);
      setVehicleDocuments([]);
    }
    if (product.key === 'property') {
      setPropertyData(getEmptyPropertyData());
      setShowPropertyTitleRegistration(false);
      setPropertyDocuments([]);
    }
    setCurrentStep(1);
  };

  const handleVehicleFieldChange = (e) => {
    const { name, value } = e.target;
    setVehicleData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePropertyFieldChange = (e) => {
    const { name, value } = e.target;
    setPropertyData((prev) => ({ ...prev, [name]: value }));
  };

  const validateSecuredCollateral = () => {
    if (isVehicleProduct) {
      return validateVehicleCollateral(vehicleData);
    }
    if (isPropertyProduct) {
      return validatePropertyCollateral(propertyData);
    }
    const invalidItem = formData.items.find(
      (item) =>
        !String(item.st_item_name || '').trim() ||
        !String(item.st_quantity || '').trim() ||
        !String(item.st_gs_weight || '').trim() ||
        !String(item.st_nt_weight || '').trim() ||
        !String(item.st_valuation || '').trim()
    );
    if (invalidItem) {
      return 'Please fill required fields for all items (Item Name, Qty, Gross Wt, Net Wt, Valuation)';
    }
    return null;
  };

  const buildVehicleItemsForSubmit = async () => {
    const uploads = getNewDocumentUploads(vehicleDocuments);
    const imageAttachments = [];
    for (let index = 0; index < uploads.length; index += 1) {
      const doc = uploads[index];
      const imageFormData = buildItemImageFormData(doc.file);
      const uploadRes = await uploadItemImage(imageFormData);
      imageAttachments.push({
        label: doc.label?.trim() || (index === 0 ? 'Vehicle photo' : `Document ${index + 1}`),
        note: doc.note?.trim() || '',
        path: uploadRes.data,
      });
    }
    const st_image = imageAttachments[0]?.path;
    const title = [
      vehicleData.brand,
      vehicleData.model,
      vehicleData.variant,
      vehicleData.registrationNo,
    ]
      .filter(Boolean)
      .join(' ');
    const valuation = String(vehicleData.assessedValue || '').trim();
    return {
      items: [
        {
          st_metal_type: 'GOLD',
          st_item_name: title || 'Vehicle',
          st_quantity: '1',
          st_gs_weight: '1',
          st_gs_type: 'GM',
          st_nt_weight: '1',
          st_nt_type: 'GM',
          st_purity: '100',
          st_rate: valuation,
          st_fine_weight: '1',
          st_valuation: valuation,
          st_image,
        },
      ],
      imageAttachments,
    };
  };

  const buildPropertyItemsForSubmit = async () => {
    const uploads = getNewDocumentUploads(propertyDocuments);
    const imageAttachments = [];
    for (let index = 0; index < uploads.length; index += 1) {
      const doc = uploads[index];
      const imageFormData = buildItemImageFormData(doc.file);
      const uploadRes = await uploadItemImage(imageFormData);
      imageAttachments.push({
        label: doc.label?.trim() || (index === 0 ? 'Property photo' : `Document ${index + 1}`),
        note: doc.note?.trim() || '',
        path: uploadRes.data,
      });
    }
    const st_image = imageAttachments[0]?.path;
    const title = [
      propertyData.propertyType,
      propertyData.ownerName,
      propertyData.unitPlotNo || propertyData.surveyGatCtsNo,
    ]
      .filter(Boolean)
      .join(' — ');
    const valuation = String(propertyData.assessedValue || '').trim();
    return {
      items: [
        {
          st_metal_type: 'GOLD',
          st_item_name: title || 'Property',
          st_quantity: '1',
          st_gs_weight: '1',
          st_gs_type: 'GM',
          st_nt_weight: '1',
          st_nt_type: 'GM',
          st_purity: '100',
          st_rate: valuation,
          st_fine_weight: '1',
          st_valuation: valuation,
          st_image,
        },
      ],
      imageAttachments,
    };
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      const updates = { [name]: type === 'checkbox' ? checked : value };

      const newForm = { ...prev, ...updates };
      const prinAmt = parseFloat(newForm.girv_prin_amt) || 0;

      if (name === 'girv_prin_amt') {
        if (newForm.girv_process_per) updates.girv_process_amt = (prinAmt * parseFloat(newForm.girv_process_per) / 100).toFixed(2);
        if (newForm.girv_charge_per) updates.girv_charge_amt = (prinAmt * parseFloat(newForm.girv_charge_per) / 100).toFixed(2);
      } else if (name === 'girv_process_per') {
        updates.girv_process_amt = (prinAmt * parseFloat(value || 0) / 100).toFixed(2);
      } else if (name === 'girv_process_amt') {
        if (prinAmt > 0) updates.girv_process_per = ((parseFloat(value || 0) / prinAmt) * 100).toFixed(2);
      } else if (name === 'girv_charge_per') {
        updates.girv_charge_amt = (prinAmt * parseFloat(value || 0) / 100).toFixed(2);
      } else if (name === 'girv_charge_amt') {
        if (prinAmt > 0) updates.girv_charge_per = ((parseFloat(value || 0) / prinAmt) * 100).toFixed(2);
      }

      const merged = { ...prev, ...updates };
      if (LOAN_DISBURSEMENT_FIELDS.has(name)) {
        updates.girv_cash_amt = calculateNetLoanDisbursement({
          principal: merged.girv_prin_amt,
          processAmt: merged.girv_process_amt,
          chargeAmt: merged.girv_charge_amt,
          firstMonthIntEnabled: merged.girv_first_int,
          roi: merged.girv_roi,
          interestMethod: merged.girv_interest_method,
          compoundFreq: merged.girv_compound_freq,
          roiType: merged.girv_roi_type,
        }).toString();
      }

      return { ...prev, ...updates };
    });
  };

  const addNewRow = () => {
    setFormData((prev) => {
      const newItem = getEmptyItem();
      const firstPurity = dynamicPurities.find(p => p.purity_metal.toUpperCase() === 'GOLD');
      if (firstPurity) {
        newItem.st_purity = firstPurity.purity_value.toString();
        const matchingRate = firmRates.find(r => r.rate_metal?.toUpperCase() === 'GOLD' && r.rate_purity?.trim().toUpperCase() === firstPurity.purity_name?.trim().toUpperCase());
        if (matchingRate) newItem.st_rate = matchingRate.rate_amount;
      }
      return {
        ...prev,
        items: [...prev.items, newItem],
      };
    });
  };

  const updateItem = (index, field, value) => {
    const updatedItems = [...formData.items];
    const item = { ...updatedItems[index], [field]: value };

    // GS == NET sync
    if (field === 'st_gs_weight') {
      item.st_nt_weight = value;
    }

    if (field === 'st_gs_type') {
      item.st_nt_type = value;
    }

    // Dynamic rate fetching
    if (field === 'st_metal_type' || field === 'st_purity') {
      const metalType = field === 'st_metal_type' ? value : item.st_metal_type;
      let purityVal = field === 'st_purity' ? value : item.st_purity;

      // Auto-select first purity if metal changes
      if (field === 'st_metal_type' || !purityVal) {
        const firstPurity = dynamicPurities.find(p => p.purity_metal.toUpperCase() === metalType.toUpperCase());
        if (firstPurity) {
          purityVal = firstPurity.purity_value.toString();
          item.st_purity = purityVal;
        } else {
          purityVal = '';
          item.st_purity = '';
        }
      }

      const matchingPurity = dynamicPurities.find(
        p => parseFloat(p.purity_value) === parseFloat(purityVal) &&
          p.purity_metal?.toUpperCase() === metalType?.toUpperCase()
      );
      const purityName = matchingPurity ? matchingPurity.purity_name : purityVal;

      const matchingRate = firmRates.find(
        r => r.rate_metal?.toUpperCase() === metalType?.toUpperCase() &&
          r.rate_purity?.trim().toUpperCase() === purityName?.toString().trim().toUpperCase()
      );

      if (matchingRate) {
        item.st_rate = matchingRate.rate_amount;
      } else {
        item.st_rate = '';
      }
    }

    // Valuation calculation
    if (['st_gs_weight', 'st_nt_weight', 'st_rate', 'st_metal_type', 'st_purity', 'st_nt_type', 'st_gs_type'].includes(field)) {
      const ntWeight = parseFloat(item.st_nt_weight) || 0;
      const rate = parseFloat(item.st_rate) || 0;
      const multiplier = item.st_nt_type === 'KG' ? 1000 : 1;

      if (ntWeight > 0 && rate > 0) {
        item.st_valuation = (ntWeight * multiplier * rate).toFixed(2);
      } else {
        item.st_valuation = '';
      }

      // Fine weight calculation
      const purityValNum = parseFloat(item.st_purity) || 0;
      if (ntWeight > 0 && purityValNum > 0) {
        item.st_fine_weight = (ntWeight * (purityValNum / 100)).toFixed(3);
      } else {
        item.st_fine_weight = '';
      }
    }

    updatedItems[index] = item;
    setFormData((prev) => ({ ...prev, items: updatedItems }));
  };

  const updateItemImage = (index, file) => {
    if (!file) return;
    if (!validateUploadFile(file)) return;
    const updatedItems = [...formData.items];
    updatedItems[index] = {
      ...updatedItems[index],
      itemImage: file,
      imageName: file.name,
      itemImagePreview: URL.createObjectURL(file),
    };
    setFormData((prev) => ({ ...prev, items: updatedItems }));
  };

  const deleteItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.girv_prin_amt || !formData.girv_start_date || !formData.girv_roi_type || !formData.girv_roi) {
        toast.error('Please fill all required fields in Loan Information');
        return;
      }
    }
    if (isSecuredFlow && currentStep === 2) {
      const collateralError = validateSecuredCollateral();
      if (collateralError) {
        toast.error(collateralError);
        return;
      }
    }
    if (currentStep < totalSteps) setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!selectedUser?.user_id) {
      toast.error('Please select a user before adding a loan.');
      return;
    }

    if (isSecuredFlow) {
      const collateralError = validateSecuredCollateral();
      if (collateralError) {
        toast.error(collateralError);
        return;
      }
    }

    // Validation for Principal Amount matching Payment Accounts
    const prinAmt = parseFloat(formData.girv_prin_amt) || 0;
    const processAmt = parseFloat(formData.girv_process_amt) || 0;
    const chargeAmt = parseFloat(formData.girv_charge_amt) || 0;
    const cashAmt = parseFloat(formData.girv_cash_amt) || 0;
    const bankAmt = parseFloat(formData.girv_bank_amt) || 0;
    const onlineAmt = parseFloat(formData.girv_online_amt) || 0;
    const cardAmt = parseFloat(formData.girv_card_amt) || 0;
    const totalPayment = cashAmt + bankAmt + onlineAmt + cardAmt;

    const firstMonthInt = formData.girv_first_int ? firstMonthPreview : 0;
    if (Math.abs(prinAmt - (totalPayment + processAmt + chargeAmt + firstMonthInt)) > 0.01) {
      const firstMonthPart =
        firstMonthInt > 0 ? ` + First Month Interest (${firstMonthInt})` : '';
      toast.error(
        `Payment sum (${totalPayment}) + Processing (${processAmt}) + Charge (${chargeAmt})${firstMonthPart} must equal Principal Amount (${prinAmt}). Please adjust the payment panel.`
      );
      return;
    }

    if (formData.girv_first_int && !formData.girv_first_int_dr_acc_id) {
      toast.error('Please select Interest Payment Account (DR) for First Month Interest.');
      return;
    }

    setIsSubmitting(true);
    try {
      let itemsForPayload = [];
      let vehicleImageAttachments = [];
      let propertyImageAttachments = [];
      if (isVehicleProduct) {
        const vehicleSubmit = await buildVehicleItemsForSubmit();
        itemsForPayload = vehicleSubmit.items;
        vehicleImageAttachments = vehicleSubmit.imageAttachments;
      } else if (isPropertyProduct) {
        const propertySubmit = await buildPropertyItemsForSubmit();
        itemsForPayload = propertySubmit.items;
        propertyImageAttachments = propertySubmit.imageAttachments;
      } else if (isSecuredFlow) {
        itemsForPayload = await Promise.all(
          formData.items.map(async (item) => {
            if (item.itemImage) {
              const imageFormData = buildItemImageFormData(item.itemImage);
              const uploadRes = await uploadItemImage(imageFormData);
              return { ...item, st_image: uploadRes.data, itemImage: undefined };
            }
            return item;
          })
        );
      }

      let girv_other_info = String(formData.girv_other_info || '').trim();
      if (isVehicleProduct) {
        const vehicleNotes = serializeVehicleOtherInfo(
          vehicleData,
          showVehicleRegistrationInsurance,
          vehicleImageAttachments
        );
        girv_other_info = girv_other_info
          ? `${vehicleNotes}\n\nOther notes: ${girv_other_info}`
          : vehicleNotes;
      } else if (isPropertyProduct) {
        const propertyNotes = serializePropertyOtherInfo(
          propertyData,
          propertyImageAttachments,
          showPropertyTitleRegistration
        );
        girv_other_info = girv_other_info
          ? `${propertyNotes}\n\nOther notes: ${girv_other_info}`
          : propertyNotes;
      }

      const payload = {
        ...formData,
        girv_other_info,
        items: itemsForPayload,
        girv_user_id: selectedUser.user_id,
        girv_first_int: formData.girv_first_int ? 'Y' : 'N',
      };

      const res = await addGirvi(payload);
      toast.success('Loan saved successfully!');

      const girvId = res?.data?.girv_id;
      if (!girvId) {
        navigate('/user/home/active-loan');
        return;
      }

      let loanForState = { girv_id: girvId };
      try {
        const detailRes = await getGirviById(girvId);
        loanForState = detailRes?.data || detailRes || loanForState;
      } catch (loadErr) {
        console.warn('Loan created; detail fetch deferred:', loadErr);
      }

      navigate(buildLoanInfoPath(girvId), {
        replace: true,
        state: { loan: loanForState },
      });
    } catch (error) {
      console.error('Error saving loan:', error);
      toast.error(error?.error || 'Failed to save loan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const loanInformation = (
    <>
      <h5 className="text-muted">Loan Information</h5>
      <div className="row g-3">
        <div className="col-12 col-md-6 col-lg-3">
          <label className="form-label fw-medium">Principal Amount <span className="text-danger">*</span></label>
          <input
            type="text"
            name="girv_prin_amt"
            placeholder="Enter principal amount"
            className="form-control border-dark"
            value={formData.girv_prin_amt}
            onChange={(e) => {
              const val = e.target.value.replace(/[^0-9.]/g, '');
              e.target.value = val;
              handleChange(e);
            }}
            required
          />
        </div>
        <div className="col-12 col-md-6 col-lg-3">
          <label className="form-label fw-medium">Loan Start Date <span className="text-danger">*</span></label>
          <input
            type="text"
            name="girv_start_date"
            ref={girv_start_dateRef}
            className="form-control border-dark"
            defaultValue={formData.girv_start_date ? moment(formData.girv_start_date).format('DD-MM-YYYY') : ''}
          />
        </div>

        <div className="col-12 col-md-6 col-lg-3">
          <label className="form-label fw-medium">Loan / Packet No</label>
          <input type="text" name="girv_packet_no" placeholder="Enter loan or packet no" className="form-control border-dark" value={formData.girv_packet_no} onChange={handleChange} />
        </div>
        <div className="col-12 col-md-6 col-lg-3">
          <label className="form-label fw-medium">Loan Locker No</label>
          <input type="text" name="girv_locker_no" placeholder="Enter locker no" className="form-control border-dark" value={formData.girv_locker_no} onChange={handleChange} />
        </div>

        <div className="col-12 col-md-6 col-lg-3">
          <label className="form-label fw-medium">Rate of Interest <span className="text-danger">*</span></label>
          <input
            type="text"
            name="girv_roi"
            placeholder="Enter rate of interest"
            className="form-control border-dark"
            value={formData.girv_roi}
            onChange={(e) => {
              const val = e.target.value.replace(/[^0-9.]/g, '');
              e.target.value = val;
              handleChange(e);
            }}
            required
          />
        </div>
        <div className="col-12 col-md-6 col-lg-6 d-flex gap-3 align-items-end">
          <div className="flex-grow-1">
            <label className="form-label fw-medium">Processing Amount</label>
            <div className="input-group border-dark">
              <input
                type="text"
                name="girv_process_per"
                placeholder='Percentage'
                className="form-control border-dark"
                value={formData.girv_process_per}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9.]/g, '');
                  e.target.value = val;
                  handleChange(e);
                }}
              />
              <span className="input-group-text border-dark">%</span>
              <input
                type="text"
                name="girv_process_amt"
                placeholder='Amount'
                className="form-control border-dark"
                value={formData.girv_process_amt}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9.]/g, '');
                  e.target.value = val;
                  handleChange(e);
                }}
              />
            </div>
          </div>
          <div className="flex-grow-1">
            <label className="form-label fw-medium">Charge Amount</label>
            <div className="input-group border-dark">
              <input
                type="text"
                name="girv_charge_per"
                placeholder='Percentage'
                className="form-control border-dark"
                value={formData.girv_charge_per}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9.]/g, '');
                  e.target.value = val;
                  handleChange(e);
                }}
              />
              <span className="input-group-text border-dark">%</span>
              <input
                type="text"
                name="girv_charge_amt"
                placeholder='Amount'
                className="form-control border-dark"
                value={formData.girv_charge_amt}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9.]/g, '');
                  e.target.value = val;
                  handleChange(e);
                }}
              />
            </div>
          </div>
        </div>


        <div className="col-12 col-md-6 col-lg-3">
          <label className="form-label fw-medium">Firm Name <span className="text-danger">*</span></label>
          <select name="girv_firm_id" className="form-select border-dark" value={formData.girv_firm_id || ''} onChange={handleChange} required disabled={firmLocked}>
            <option value="" disabled>Select firm</option>
            {firms.map(firm => (
              <option key={firm.firm_id} value={firm.firm_id}>
                {firm.firm_name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-6 col-lg-3">
          <label className="form-label fw-medium">Interest Method <span className="text-danger">*</span></label>
          <select name="girv_interest_method" className="form-select border-dark" value={formData.girv_interest_method} onChange={handleChange} required>
            <option value="simple">Simple</option>
            <option value="compound">Compound</option>
          </select>
        </div>
        {formData.girv_interest_method === 'compound' && (
          <div className="col-12 col-md-6 col-lg-3">
            <label className="form-label fw-medium">Compound Freq <span className="text-danger">*</span></label>
            <select name="girv_compound_freq" className="form-select border-dark" value={formData.girv_compound_freq} onChange={handleChange} required>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="half_yearly">Half Yearly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
        )}
        <div className="col-12 col-md-6 col-lg-3">
          <label className="form-label fw-medium">Interest Option <span className="text-danger">*</span></label>
          <select name="girv_roi_type" className="form-select border-dark" value={formData.girv_roi_type} onChange={handleChange} required>
            <option value="" disabled>Select option</option>
            <option value="monthly">Monthly</option>
            <option value="annually">Annual</option>
          </select>
        </div>

        <div className="col-12 col-md-6 col-lg-3 d-flex align-items-center">
          <div className="form-check mt-4">
            <input type="checkbox" name="girv_first_int" className="form-check-input" id="firstMonthInt" checked={formData.girv_first_int} onChange={handleChange} />
            <label className="form-check-label fw-medium" htmlFor="firstMonthInt">
              First Month Interest
              {formData.girv_first_int && firstMonthPreview > 0 ? (
                <span className="text-success ms-1">
                  (₹{firstMonthPreview.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                </span>
              ) : null}
            </label>
          </div>
        </div>
        <div className="col-12 col-md-6 col-lg-3">
          {formData.girv_first_int && (
            <>
              <label className="form-label fw-medium">Interest Payment Account (DR) <span className="text-danger">*</span></label>
              <select name="girv_first_int_dr_acc_id" className="form-select border-dark" value={formData.girv_first_int_dr_acc_id || ''} onChange={handleChange} required>
                <option value="" disabled>Select account</option>
                {accounts.map(acc => (
                  <option key={acc.acc_id} value={acc.acc_id}>{acc.acc_name}</option>
                ))}
              </select>
            </>
          )}
        </div>

      </div>
    </>
  );

  const jewelleryInformation = (
    <>
      <h5 className="text-muted mt-3">Jewellery Information</h5>
      <div className="table-responsive mb-3">
        <table className="table table-bordered table-hover mb-0">
          <thead>
            <tr className="table-light align-middle" style={{ fontSize: '0.85rem' }}>
              <th className="text-center fw-bold px-1" style={{ width: '7%', minWidth: '50px' }}>METAL <span className="text-danger">*</span></th>
              <th className="text-center fw-bold px-1" style={{ width: '20%', minWidth: '120px' }}>ITEM NAME <span className="text-danger">*</span></th>
              <th className="text-center fw-bold px-1" style={{ width: '5%', minWidth: '65px' }}>QTY <span className="text-danger">*</span></th>
              <th className="text-center fw-bold px-1" style={{ width: '13%', minWidth: '95px' }}>GS WT <span className="text-danger">*</span></th>
              <th className="text-center fw-bold px-1" style={{ width: '13%', minWidth: '95px' }}>NT WT <span className="text-danger">*</span></th>
              <th className="text-center fw-bold px-1" style={{ width: '7%', minWidth: '60px' }}>PURITY <span className="text-danger">*</span></th>
              <th className="text-center fw-bold px-1" style={{ width: '8%', minWidth: '70px' }}>RATE <span className="text-danger">*</span></th>
              <th className="text-center fw-bold px-1" style={{ width: '8%', minWidth: '50px' }}>FINE WT</th>
              <th className="text-center fw-bold px-1" style={{ width: '15%', minWidth: '100px' }}>VALUATION <span className="text-danger">*</span></th>
              <th className="text-center fw-bold px-1" style={{ width: '6%', minWidth: '45px' }}>IMAGE</th>
              <th className="text-center fw-bold px-1" style={{ width: '6%', minWidth: '45px' }}>ACTION</th>
            </tr>
          </thead>
          <tbody>
            {formData.items.map((item, index) => (
              <tr key={index}>
                <td className="px-1 py-1">
                  <select
                    className="form-select form-select-sm px-1 border-secondary"
                    value={item.st_metal_type}
                    onChange={(e) => updateItem(index, 'st_metal_type', e.target.value)}
                    style={{ fontSize: '0.85rem' }}
                  >
                    <option value="GOLD">GOLD</option>
                    <option value="SILVER">SILVER</option>
                  </select>
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    className="form-control form-control-sm px-1 border-secondary"
                    value={item.st_item_name}
                    onChange={(e) => updateItem(index, 'st_item_name', e.target.value)}
                    placeholder="Item Name"
                    style={{ fontSize: '0.85rem' }}
                  />
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    className="form-control form-control-sm px-1 text-center border-secondary"
                    value={item.st_quantity}
                    onChange={(e) => updateItem(index, 'st_quantity', e.target.value)}
                    placeholder="Qty"
                    style={{ fontSize: '0.85rem' }}
                  />
                </td>
                <td className="px-1 py-1">
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control px-1 text-end border-secondary"
                      value={item.st_gs_weight}
                      onChange={(e) => updateItem(index, 'st_gs_weight', e.target.value)}
                      placeholder="GS WT"
                      style={{ fontSize: '0.85rem' }}
                    />
                    <select
                      className="form-control px-0 text-center border-secondary no-arrow"
                      style={{ maxWidth: '45px', fontSize: '0.85rem', appearance: 'none', WebkitAppearance: 'none', paddingRight: 0 }}
                      value={item.st_gs_type}
                      onChange={(e) => updateItem(index, 'st_gs_type', e.target.value)}
                    >
                      <option value="GM">GM</option>
                      <option value="KG">KG</option>
                    </select>
                  </div>
                </td>
                <td className="px-1 py-1">
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control px-1 text-end border-secondary"
                      value={item.st_nt_weight}
                      onChange={(e) => updateItem(index, 'st_nt_weight', e.target.value)}
                      placeholder="NT WT"
                      style={{ fontSize: '0.85rem' }}
                    />
                    <select
                      className="form-control px-0 text-center border-secondary no-arrow"
                      style={{ maxWidth: '45px', fontSize: '0.85rem', appearance: 'none', WebkitAppearance: 'none', paddingRight: 0 }}
                      value={item.st_nt_type}
                      onChange={(e) => updateItem(index, 'st_nt_type', e.target.value)}
                    >
                      <option value="GM">GM</option>
                      <option value="KG">KG</option>
                    </select>
                  </div>
                </td>
                <td className="px-1 py-1">
                  <select
                    className="form-control form-control-sm px-1 text-center border-secondary no-arrow"
                    value={item.st_purity}
                    onChange={(e) => updateItem(index, 'st_purity', e.target.value)}
                    style={{ fontSize: '0.85rem', appearance: 'none', WebkitAppearance: 'none', paddingRight: 0 }}
                  >
                    <option value="">Select</option>
                    {dynamicPurities
                      .filter(p => p.purity_metal.toUpperCase() === item.st_metal_type.toUpperCase())
                      .map(p => (
                        <option key={p.purity_uuid} value={p.purity_value}>{p.purity_value} %</option>
                      ))
                    }
                  </select>
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    className="form-control form-control-sm px-1 text-end border-secondary"
                    value={item.st_rate}
                    onChange={(e) => updateItem(index, 'st_rate', e.target.value)}
                    placeholder="Rate"
                    style={{ fontSize: '0.85rem' }}
                  />
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    className="form-control form-control-sm px-1 text-end border-secondary"
                    value={item.st_fine_weight}
                    onChange={(e) => updateItem(index, 'st_fine_weight', e.target.value)}
                    placeholder="FN WT"
                    style={{ fontSize: '0.85rem' }}
                  />
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    className="form-control form-control-sm px-1 text-end border-secondary"
                    value={item.st_valuation}
                    onChange={(e) => updateItem(index, 'st_valuation', e.target.value)}
                    placeholder="Valuation"
                    style={{ fontSize: '0.85rem' }}
                  />
                </td>
                <td className="text-center px-1 py-1 position-relative">
                  <ImageUploadSquare
                    size="mini"
                    preview={item.itemImagePreview || null}
                    onFile={(file) => updateItemImage(index, file)}
                    modalTitle={item.itemImagePreview ? 'Change Item Image' : 'Item Image'}
                    showRemove={false}
                  />
                </td>
                <td className="text-center px-1 py-1">
                  <div className="d-flex justify-content-center gap-1">
                    {formData.items.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger p-1"
                        onClick={() => deleteItem(index)}
                        style={{ minWidth: '30px' }}
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    )}
                    {index === formData.items.length - 1 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary p-1"
                        onClick={addNewRow}
                        style={{ minWidth: '30px' }}
                      >
                        <i className="bi bi-plus"></i>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  const collateralInformation = isVehicleProduct ? (
    <AddLoanVehicleForm
      vehicleData={vehicleData}
      onFieldChange={handleVehicleFieldChange}
      showRegistrationInsurance={showVehicleRegistrationInsurance}
      onToggleRegistrationInsurance={setShowVehicleRegistrationInsurance}
      ltvPercent={vehicleLtvPercent}
      vehicleDocuments={vehicleDocuments}
      onAddVehicleDocument={(doc) => setVehicleDocuments((prev) => [...prev, doc])}
      onRemoveVehicleDocument={(index) =>
        setVehicleDocuments((prev) => {
          const removed = prev[index];
          if (removed?.preview?.startsWith('blob:')) URL.revokeObjectURL(removed.preview);
          return prev.filter((_, i) => i !== index);
        })
      }
      onReplaceVehicleDocument={(index, file) =>
        setVehicleDocuments((prev) =>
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
      onUpdateVehicleDocument={(index, patch) =>
        setVehicleDocuments((prev) => prev.map((doc, i) => (i === index ? { ...doc, ...patch } : doc)))
      }
    />
  ) : isPropertyProduct ? (
    <AddLoanPropertyForm
      propertyData={propertyData}
      onFieldChange={handlePropertyFieldChange}
      showTitleRegistrationMortgage={showPropertyTitleRegistration}
      onToggleTitleRegistrationMortgage={setShowPropertyTitleRegistration}
      ltvPercent={propertyLtvPercent}
      principalAmount={formData.girv_prin_amt}
      propertyDocuments={propertyDocuments}
      onAddPropertyDocument={(doc) => setPropertyDocuments((prev) => [...prev, doc])}
      onRemovePropertyDocument={(index) =>
        setPropertyDocuments((prev) => {
          const removed = prev[index];
          if (removed?.preview?.startsWith('blob:')) URL.revokeObjectURL(removed.preview);
          return prev.filter((_, i) => i !== index);
        })
      }
      onReplacePropertyDocument={(index, file) =>
        setPropertyDocuments((prev) =>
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
      onUpdatePropertyDocument={(index, patch) =>
        setPropertyDocuments((prev) => prev.map((doc, i) => (i === index ? { ...doc, ...patch } : doc)))
      }
    />
  ) : (
    jewelleryInformation
  );

  const paymentDetails = (
    <>
      <h5 className="text-muted mt-3">Payment Information</h5>

      {/* Cash Payment Row */}
      <div className="row g-3">
        <div className="col-12 col-md-4 col-lg-4 mb-3">
          <select
            name="girv_cash_acc_id"
            className="form-select border-dark"
            value={formData.girv_cash_acc_id}
            onChange={handleChange}
          >
            <option value="">Select Account</option>
            {accounts.map(acc => (
              <option key={acc.acc_id} value={acc.acc_id}>{acc.acc_name}</option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <input
            type="text"
            name="girv_cash_info"
            placeholder="Cash Information"
            className="form-control border-dark"
            value={formData.girv_cash_info}
            onChange={handleChange}
          />
        </div>
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <input
            type="text"
            inputMode="decimal"
            name="girv_cash_amt"
            placeholder="Cash Amount"
            className="form-control border-dark"
            value={formData.girv_cash_amt}
            onChange={handleChange}
          />
        </div>
      </div>

      {/* Bank Payment Row */}
      <div className="row g-3">
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <select
            name="girv_bank_acc_id"
            className="form-select border-dark"
            value={formData.girv_bank_acc_id}
            onChange={handleChange}
          >
            <option value="">Select Account</option>
            {accounts.map(acc => (
              <option key={acc.acc_id} value={acc.acc_id}>{acc.acc_name}</option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <input
            type="text"
            name="girv_bank_info"
            placeholder="Bank Information"
            className="form-control border-dark"
            value={formData.girv_bank_info}
            onChange={handleChange}
          />
        </div>
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <input
            type="text"
            inputMode="decimal"
            name="girv_bank_amt"
            placeholder="Bank Amount"
            className="form-control border-dark"
            value={formData.girv_bank_amt}
            onChange={handleChange}
          />
        </div>
      </div>

      {/* Online Payment Row */}
      <div className="row g-3">
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <select
            name="girv_online_acc_id"
            className="form-select border-dark"
            value={formData.girv_online_acc_id}
            onChange={handleChange}
          >
            <option value="">Select Account</option>
            {accounts.map(acc => (
              <option key={acc.acc_id} value={acc.acc_id}>{acc.acc_name}</option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <input
            type="text"
            name="girv_online_info"
            placeholder="Online Information"
            className="form-control border-dark"
            value={formData.girv_online_info}
            onChange={handleChange}
          />
        </div>
        <div className="col-12 col-md-4 col-lg-4 mb-3">
          <input
            type="text"
            inputMode="decimal"
            name="girv_online_amt"
            placeholder="Online Amount"
            className="form-control border-dark"
            value={formData.girv_online_amt}
            onChange={handleChange}
          />
        </div>
      </div>

      {/* Card Payment Row */}
      <div className="row g-3">
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <select
            name="girv_card_acc_id"
            className="form-select border-dark"
            value={formData.girv_card_acc_id}
            onChange={handleChange}
          >
            <option value="">Select Account</option>
            {accounts.map(acc => (
              <option key={acc.acc_id} value={acc.acc_id}>{acc.acc_name}</option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <input
            type="text"
            name="girv_card_info"
            placeholder="Card Information"
            className="form-control border-dark"
            value={formData.girv_card_info}
            onChange={handleChange}
          />
        </div>
        <div className="col-12 col-md-4 col-lg-4  mb-3">
          <input
            type="text"
            inputMode="decimal"
            name="girv_card_amt"
            placeholder="Card Amount"
            className="form-control border-dark"
            value={formData.girv_card_amt}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-md-6 col-lg-6 mt-3">
          <label className="form-label fw-medium">Payment Other Info / Remarks</label>
          <textarea name="girv_pay_info" rows={2} placeholder="Enter remarks, reference numbers, etc." className="form-control border-dark" value={formData.girv_pay_info} onChange={handleChange} />
        </div>
        <div className="col-12 col-md-6 col-lg-6 mt-3">
          <label className="form-label fw-medium">Other Information</label>
          <textarea name="girv_other_info" rows={2} placeholder="Enter any extra notes or conditions..." className="form-control border-dark" value={formData.girv_other_info} onChange={handleChange} />
        </div>
      </div>
    </>
  );

  const progressBar = (
    <div className="progress mt-3 mb-4" style={{ height: '8px' }}>
      <div className="progress-bar bg-primary" role="progressbar" style={{ width: `${(currentStep / totalSteps) * 100}%` }} aria-valuenow={currentStep} aria-valuemin="1" aria-valuemax={totalSteps}></div>
    </div>
  );

  const navigationButtons = (
    <div className="d-flex justify-content-between mt-4">
      {currentStep > 1 && (
        <button type="button" className="btn btn-secondary" onClick={handleBack}>Back</button>
      )}
      {currentStep < totalSteps ? (
        <button type="button" className="btn btn-primary ms-auto" onClick={handleNext}>Next</button>
      ) : (
        <button type="submit" className="btn btn-primary btn-lg px-5 ms-auto" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
              Adding...
            </>
          ) : (
            'Save Loan'
          )}
        </button>
      )}
    </div>
  );

  return (
    <div className="card p-0 border-0 border-md-1 border-secondary">
      <div className="position-relative mb-3 pb-md-0 mt-2">
        <div className="position-absolute top-0 start-0 z-1">
          <FormUniqueCodeBadge entityType="LOAN" />
        </div>
        <div className="position-absolute top-0 end-0 d-flex align-items-center h-100 z-1 ms-2">
          <div
            className="d-flex flex-wrap justify-content-end gap-2 add-loan-product-tabs"
            role="group"
            aria-label="Loan product type"
          >
            {ADD_LOAN_PRODUCTS.map((product) => {
              const TabIcon = product.Icon;
              return (
                <button
                  key={product.key}
                  type="button"
                  className={`btn btn-sm d-inline-flex align-items-center gap-1 add-loan-product-tabs__btn add-loan-product-tabs__btn--${product.tone} ${
                    loanProduct === product.key ? 'is-active' : ''
                  }`}
                  onClick={() => selectLoanProduct(product.key)}
                >
                  <TabIcon className="add-loan-product-tabs__icon" size={15} aria-hidden />
                  <span>{product.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <h4 className="card-title text-center fw-bold m-0 py-1">Add New Loan</h4>
      </div>

      <form ref={formRef} noValidate onSubmit={handleSubmit}>
        {isMobile ? (
          <>
            {progressBar}
            {currentStep === 1 && loanInformation}
            {currentStep === 2 && (isSecuredFlow ? collateralInformation : paymentDetails)}
            {currentStep === 3 && isSecuredFlow && paymentDetails}
            {navigationButtons}
          </>
        ) : (
          <>
            {loanInformation}
            {isSecuredFlow && collateralInformation}
            {paymentDetails}
            <div className="d-grid d-md-block text-center mt-5">
              <button type="submit" className="btn btn-primary btn-lg px-5" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Adding...
                  </>
                ) : (
                  'Add New Loan'
                )}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
};

export default AddLoan;