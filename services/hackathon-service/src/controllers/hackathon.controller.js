import mongoose from 'mongoose';
import Hackathon, { slugify } from '../models/Hackathon.js';

export async function createHackathon(req, res, next) {
  try {
    const {
      title,
      description,
      organizer,
      themes,
      problemStatements,
      eligibility,
      requiredSkills,
      registrationStartDate,
      registrationDeadline,
      eventStartDate,
      eventEndDate,
      prizes,
      mode,
      location,
      registrationUrl,
      bannerUrl,
      status,
      isFeatured,
      isPublished,
    } = req.body;

    if (!title || !description || !organizer || !registrationDeadline || !eventStartDate || !eventEndDate) {
      return res.status(400).json({
        success: false,
        message: 'Required fields missing: title, description, organizer, registrationDeadline, eventStartDate, eventEndDate',
      });
    }

    let slug = req.body.slug ? slugify(req.body.slug) : slugify(title);
    // Ensure slug uniqueness
    const existing = await Hackathon.findOne({ slug });
    if (existing) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const hackathon = await Hackathon.create({
      title,
      slug,
      description,
      organizer,
      themes: themes || [],
      problemStatements: problemStatements || [],
      eligibility,
      requiredSkills: requiredSkills || [],
      registrationStartDate: registrationStartDate || Date.now(),
      registrationDeadline,
      eventStartDate,
      eventEndDate,
      prizes: prizes || [],
      mode: mode || 'ONLINE',
      location: location || 'Virtual',
      registrationUrl: registrationUrl || '',
      bannerUrl: bannerUrl || '',
      status: status || 'UPCOMING',
      isFeatured: Boolean(isFeatured),
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: 'Hackathon created successfully',
      hackathon,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'Hackathon with this slug already exists' });
    }
    next(err);
  }
}

export async function listHackathons(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const skip = (page - 1) * limit;

    const filter = {};
    const isAdmin = req.user?.role === 'ADMIN';
    const includeDrafts = isAdmin && req.query.includeDrafts === 'true';

    if (!includeDrafts) {
      filter.isPublished = { $ne: false };
    } else if (req.query.isPublished === 'true') {
      filter.isPublished = true;
    } else if (req.query.isPublished === 'false') {
      filter.isPublished = false;
    }

    if (req.query.mode) {
      filter.mode = req.query.mode.toUpperCase();
    }
    if (req.query.status) {
      filter.status = req.query.status.toUpperCase();
    }
    if (req.query.theme) {
      filter.themes = { $in: [new RegExp(`^${req.query.theme.trim()}$`, 'i')] };
    }
    if (req.query.skill) {
      filter.requiredSkills = { $in: [new RegExp(`^${req.query.skill.trim()}$`, 'i')] };
    }
    if (req.query.organizer) {
      filter.organizer = new RegExp(req.query.organizer.trim(), 'i');
    }

    const queries = [
      Hackathon.find(filter)
        .sort({ isFeatured: -1, eventStartDate: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Hackathon.countDocuments(filter),
    ];

    if (isAdmin) {
      queries.push(
        Hackathon.countDocuments({}),
        Hackathon.countDocuments({ isPublished: { $ne: false } }),
        Hackathon.countDocuments({ isPublished: false })
      );
    }

    const [hackathons, total, allCount, publishedCount, draftCount] = await Promise.all(queries);

    const response = {
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      count: hackathons.length,
      hackathons,
    };

    if (isAdmin) {
      response.stats = {
        total: allCount,
        published: publishedCount,
        draft: draftCount,
      };
    }

    return res.status(200).json(response);
  } catch (err) {
    next(err);
  }
}

export async function getHackathonById(req, res, next) {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 0) {
      return next();
    }
    let query;

    // Check if valid ObjectId or slug
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      query = { $or: [{ _id: id }, { slug: id }] };
    } else {
      query = { slug: id };
    }

    const hackathon = await Hackathon.findOne(query).lean();
    if (!hackathon || (hackathon.isPublished === false && req.user?.role !== 'ADMIN')) {
      return next();
    }

    return res.status(200).json({
      success: true,
      hackathon,
    });
  } catch (err) {
    next(err);
  }
}

export async function searchHackathons(req, res, next) {
  try {
    const { q, skills, themes, mode, status } = req.query;
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const skip = (page - 1) * limit;

    const filter = {};
    const isAdmin = req.user?.role === 'ADMIN';
    if (!(isAdmin && req.query.includeDrafts === 'true')) {
      filter.isPublished = { $ne: false };
    }

    if (q && q.trim()) {
      filter.$or = [
        { title: { $regex: q.trim(), $options: 'i' } },
        { description: { $regex: q.trim(), $options: 'i' } },
        { organizer: { $regex: q.trim(), $options: 'i' } },
        { themes: { $in: [new RegExp(q.trim(), 'i')] } },
        { requiredSkills: { $in: [new RegExp(q.trim(), 'i')] } },
      ];
    }

    if (skills) {
      const skillsArr = skills.split(',').map((s) => s.trim()).filter(Boolean);
      if (skillsArr.length) {
        filter.requiredSkills = { $in: skillsArr.map((s) => new RegExp(`^${s}$`, 'i')) };
      }
    }

    if (themes) {
      const themesArr = themes.split(',').map((t) => t.trim()).filter(Boolean);
      if (themesArr.length) {
        filter.themes = { $in: themesArr.map((t) => new RegExp(`^${t}$`, 'i')) };
      }
    }

    if (mode) filter.mode = mode.toUpperCase();
    if (status) filter.status = status.toUpperCase();

    const [hackathons, total] = await Promise.all([
      Hackathon.find(filter)
        .sort({ eventStartDate: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Hackathon.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      query: q || '',
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hackathons,
    });
  } catch (err) {
    next(err);
  }
}

export async function getFeaturedHackathons(req, res, next) {
  try {
    const featured = await Hackathon.find({
      isPublished: { $ne: false },
      $or: [{ isFeatured: true }, { status: 'UPCOMING' }],
    })
      .sort({ isFeatured: -1, eventStartDate: 1 })
      .limit(6)
      .lean();

    return res.status(200).json({
      success: true,
      count: featured.length,
      hackathons: featured,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProblemStatements(req, res, next) {
  try {
    const { id } = req.params;
    let query = id.match(/^[0-9a-fA-F]{24}$/) ? { $or: [{ _id: id }, { slug: id }] } : { slug: id };

    const hackathon = await Hackathon.findOne(query, 'problemStatements title slug isPublished').lean();
    if (!hackathon || (hackathon.isPublished === false && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ success: false, message: 'Hackathon not found' });
    }

    return res.status(200).json({
      success: true,
      hackathonId: hackathon._id,
      hackathonTitle: hackathon.title,
      count: hackathon.problemStatements?.length || 0,
      problemStatements: hackathon.problemStatements || [],
    });
  } catch (err) {
    next(err);
  }
}

export async function updateHackathon(req, res, next) {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    delete updateData._id;
    delete updateData.createdBy;

    if (updateData.title && !updateData.slug) {
      updateData.slug = slugify(updateData.title);
    }

    const query = id.match(/^[0-9a-fA-F]{24}$/) ? { $or: [{ _id: id }, { slug: id }] } : { slug: id };
    const hackathon = await Hackathon.findOneAndUpdate(query, { $set: updateData }, { new: true, runValidators: true });

    if (!hackathon) {
      return res.status(404).json({ success: false, message: 'Hackathon not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Hackathon updated successfully',
      hackathon,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteHackathon(req, res, next) {
  try {
    const { id } = req.params;
    const query = id.match(/^[0-9a-fA-F]{24}$/) ? { $or: [{ _id: id }, { slug: id }] } : { slug: id };
    const deleted = await Hackathon.findOneAndDelete(query);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Hackathon not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Hackathon deleted successfully',
      hackathonId: deleted._id,
    });
  } catch (err) {
    next(err);
  }
}
