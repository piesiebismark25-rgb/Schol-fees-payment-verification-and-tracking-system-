import { DepartmentModel, ProgrammeModel, AcademicYearModel, SemesterModel } from '../models/Academic.js';
import { AuditLogModel } from '../models/AuditLog.js';

// DEPARTMENTS
export async function getDepartments(req, res, next) {
  try {
    const list = await DepartmentModel.find();
    res.json({ success: true, departments: list });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req, res, next) {
  try {
    const { name, code, faculty, description } = req.body;
    if (!name || !code || !faculty) {
      return res.status(400).json({ success: false, message: 'Name, Code, and Faculty are required.' });
    }
    const created = await DepartmentModel.create({
      name,
      code: code.toUpperCase().trim(),
      faculty,
      description
    });
    res.status(201).json({ success: true, department: created });
  } catch (err) {
    next(err);
  }
}

// PROGRAMMES
export async function getProgrammes(req, res, next) {
  try {
    const list = await ProgrammeModel.find();
    const departments = await DepartmentModel.find();
    const deptMap = new Map(departments.map(d => [d._id || d.id, d.name]));
    const enriched = list.map(p => ({
      ...p,
      departmentName: deptMap.get(p.departmentId) || 'Unknown Department'
    }));
    res.json({ success: true, programmes: enriched });
  } catch (err) {
    next(err);
  }
}

export async function createProgramme(req, res, next) {
  try {
    const { name, code, departmentId, durationYears, levelRange } = req.body;
    if (!name || !code || !departmentId) {
      return res.status(400).json({ success: false, message: 'Name, Code, and Department are required.' });
    }
    const created = await ProgrammeModel.create({
      name,
      code: code.toUpperCase().trim(),
      departmentId,
      durationYears: Number(durationYears) || 4,
      levelRange: levelRange || [100, 200, 300, 400]
    });
    res.status(201).json({ success: true, programme: created });
  } catch (err) {
    next(err);
  }
}

// ACADEMIC YEARS
export async function getAcademicYears(req, res, next) {
  try {
    const list = await AcademicYearModel.find();
    res.json({ success: true, academicYears: list });
  } catch (err) {
    next(err);
  }
}

export async function createAcademicYear(req, res, next) {
  try {
    const { name, startDate, endDate, isCurrent } = req.body;
    if (!name || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'Name, Start Date, and End Date are required.' });
    }
    if (isCurrent) {
      const all = await AcademicYearModel.find();
      for (const y of all) {
        if (y.isCurrent) await AcademicYearModel.updateById(y._id || y.id, { isCurrent: false });
      }
    }
    const created = await AcademicYearModel.create({
      name,
      startDate,
      endDate,
      isCurrent: !!isCurrent,
      status: isCurrent ? 'active' : 'upcoming'
    });
    res.status(201).json({ success: true, academicYear: created });
  } catch (err) {
    next(err);
  }
}

// SEMESTERS
export async function getSemesters(req, res, next) {
  try {
    const { academicYearId } = req.query;
    const filter = academicYearId ? { academicYearId } : {};
    const list = await SemesterModel.find(filter);
    res.json({ success: true, semesters: list });
  } catch (err) {
    next(err);
  }
}

export async function createSemester(req, res, next) {
  try {
    const { name, academicYearId, startDate, endDate, isCurrent } = req.body;
    if (!name || !academicYearId || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'Name, Academic Year, Start Date, and End Date are required.' });
    }
    if (isCurrent) {
      const all = await SemesterModel.find();
      for (const s of all) {
        if (s.isCurrent) await SemesterModel.updateById(s._id || s.id, { isCurrent: false });
      }
    }
    const created = await SemesterModel.create({
      name,
      academicYearId,
      startDate,
      endDate,
      isCurrent: !!isCurrent,
      status: isCurrent ? 'active' : 'upcoming'
    });
    res.status(201).json({ success: true, semester: created });
  } catch (err) {
    next(err);
  }
}

