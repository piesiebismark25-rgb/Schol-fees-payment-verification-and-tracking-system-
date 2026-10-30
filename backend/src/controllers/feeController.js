import { FeeCategoryModel, FeeStructureModel } from '../models/FeeStructure.js';
import { ProgrammeModel, AcademicYearModel, SemesterModel } from '../models/Academic.js';
import { AuditLogModel } from '../models/AuditLog.js';

// FEE CATEGORIES
export async function getFeeCategories(req, res, next) {
  try {
    const categories = await FeeCategoryModel.find();
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
}

export async function createFeeCategory(req, res, next) {
  try {
    const { name, code, isMandatory, description } = req.body;
    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Category Name and Code are required.' });
    }
    const created = await FeeCategoryModel.create({
      name,
      code: code.toUpperCase().trim(),
      isMandatory: isMandatory !== undefined ? !!isMandatory : true,
      description: description || ''
    });
    res.status(201).json({ success: true, category: created });
  } catch (err) {
    next(err);
  }
}

// FEE STRUCTURES
export async function getFeeStructures(req, res, next) {
  try {
    const { academicYearId, semesterId, programmeId, level } = req.query;
    const filter = {};
    if (academicYearId) filter.academicYearId = academicYearId;
    if (semesterId) filter.semesterId = semesterId;
    if (programmeId) filter.programmeId = programmeId;
    if (level) filter.level = Number(level);

    const structures = await FeeStructureModel.find(filter);

    // Enrich with names
    const programmes = await ProgrammeModel.find();
    const years = await AcademicYearModel.find();
    const semesters = await SemesterModel.find();

    const progMap = new Map(programmes.map(p => [p._id || p.id, p.name]));
    const yrMap = new Map(years.map(y => [y._id || y.id, y.name]));
    const semMap = new Map(semesters.map(s => [s._id || s.id, s.name]));

    const enriched = structures.map(s => ({
      ...s,
      programmeName: progMap.get(s.programmeId) || 'All Programmes',
      academicYearName: yrMap.get(s.academicYearId) || 'Current Academic Year',
      semesterName: semMap.get(s.semesterId) || 'Current Semester'
    }));

    res.json({ success: true, feeStructures: enriched });
  } catch (err) {
    next(err);
  }
}

export async function createFeeStructure(req, res, next) {
  try {
    const { name, academicYearId, semesterId, programmeId, level, items } = req.body;
    if (!name || !academicYearId || !semesterId || !programmeId || !level || !items || items.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Name, Academic Year, Semester, Programme, Level, and at least one fee item are required.' 
      });
    }

    const totalAmount = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const created = await FeeStructureModel.create({
      name,
      academicYearId,
      semesterId,
      programmeId,
      level: Number(level),
      currency: 'GHS',
      items,
      totalAmount,
      status: 'active'
    });

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id,
      userName: req.user?.name,
      role: req.user?.role,
      action: 'CREATE_FEE_STRUCTURE',
      resource: 'FeeStructure',
      resourceId: created._id || created.id,
      details: `Created fee structure "${name}" total GHS ${totalAmount} for Level ${level}`,
      ipAddress: req.ip
    });

    res.status(201).json({ success: true, feeStructure: created });
  } catch (err) {
    next(err);
  }
}

export async function updateFeeStructure(req, res, next) {
  try {
    const { id } = req.params;
    const updated = await FeeStructureModel.updateById(id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Fee structure not found.' });
    }

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id,
      userName: req.user?.name,
      role: req.user?.role,
      action: 'UPDATE_FEE_STRUCTURE',
      resource: 'FeeStructure',
      resourceId: id,
      details: `Updated fee structure ID: ${id}`,
      ipAddress: req.ip
    });

    res.json({ success: true, feeStructure: updated });
  } catch (err) {
    next(err);
  }
}

