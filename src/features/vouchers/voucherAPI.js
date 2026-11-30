import { collection, addDoc, doc, deleteDoc, updateDoc, serverTimestamp, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export const checkVoucherCodeExists = async (code, excludeId = null) => {
  if (!code) return false;
  const q = query(collection(db, 'vouchers'), where('code', '==', code.trim().toUpperCase()));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return false;
  if (!excludeId) return true;
  return snapshot.docs.some((d) => d.id !== excludeId);
};

export const addVoucherAPI = async (voucherData) => {
  const startDate = voucherData?.dateRange?.[0]
    ? Timestamp.fromDate(voucherData.dateRange[0].toDate ? voucherData.dateRange[0].toDate() : new Date(voucherData.dateRange[0]))
    : (voucherData?.startDate || serverTimestamp());

  const endDate = voucherData?.dateRange?.[1]
    ? Timestamp.fromDate(voucherData.dateRange[1].toDate ? voucherData.dateRange[1].toDate() : new Date(voucherData.dateRange[1]))
    : (voucherData?.endDate || null);

  const payload = {
    code: (voucherData?.code || '').trim().toUpperCase(),
    description: voucherData?.description || '',
    type: voucherData?.type || 'fixed',
    value: Number(voucherData?.value) || 0,
    maxDiscount: voucherData?.type === 'percentage' && voucherData?.maxDiscount !== undefined && voucherData?.maxDiscount !== null ? Number(voucherData.maxDiscount) : null,
    minOrder: voucherData?.minOrder !== undefined && voucherData?.minOrder !== null ? Number(voucherData.minOrder) : 0,
    usageLimit: Number(voucherData?.usageLimit) || 0,
    usageCount: voucherData?.usageCount !== undefined ? Number(voucherData.usageCount) : 0,
    isActive: voucherData?.isActive !== undefined ? Boolean(voucherData.isActive) : true,
    startDate,
    endDate,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'vouchers'), payload);
  return docRef.id;
};

export const updateVoucherAPI = async (voucherId, voucherData) => {
  const voucherRef = doc(db, 'vouchers', voucherId);
  const updatePayload = {
    updatedAt: serverTimestamp(),
  };

  if (voucherData?.code !== undefined) {
    updatePayload.code = voucherData.code.trim().toUpperCase();
  }
  if (voucherData?.description !== undefined) {
    updatePayload.description = voucherData.description;
  }
  if (voucherData?.type !== undefined) {
    updatePayload.type = voucherData.type;
  }
  if (voucherData?.value !== undefined) {
    updatePayload.value = Number(voucherData.value);
  }
  if (voucherData?.minOrder !== undefined) {
    updatePayload.minOrder = Number(voucherData.minOrder);
  }
  if (voucherData?.usageLimit !== undefined) {
    updatePayload.usageLimit = Number(voucherData.usageLimit);
  }
  if (voucherData?.isActive !== undefined) {
    updatePayload.isActive = Boolean(voucherData.isActive);
  }
  if (voucherData?.type === 'percentage') {
    updatePayload.maxDiscount = voucherData.maxDiscount !== undefined && voucherData.maxDiscount !== null ? Number(voucherData.maxDiscount) : null;
  } else if (voucherData?.type === 'fixed') {
    updatePayload.maxDiscount = null;
  }
  if (voucherData?.dateRange?.[0] && voucherData?.dateRange?.[1]) {
    updatePayload.startDate = Timestamp.fromDate(
      voucherData.dateRange[0].toDate ? voucherData.dateRange[0].toDate() : new Date(voucherData.dateRange[0])
    );
    updatePayload.endDate = Timestamp.fromDate(
      voucherData.dateRange[1].toDate ? voucherData.dateRange[1].toDate() : new Date(voucherData.dateRange[1])
    );
  }

  await updateDoc(voucherRef, updatePayload);
  return voucherId;
};

export const deleteVoucherAPI = async (voucherId) => {
  await deleteDoc(doc(db, 'vouchers', voucherId));
  return voucherId;
};
