import Scheme from "../models/Scheme.js";
import SchemeApplication from "../models/SchemeApplication.js";

export async function getUserDashboard(req, res) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const preferredCategories = req.user.preferredCategories || [];
  const [newest, trendingIds, recommended] = await Promise.all([
    Scheme.find().sort({ createdAt: -1 }).limit(4).lean(),
    SchemeApplication.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: "$schemeId", clicks: { $sum: 1 } } },
      { $sort: { clicks: -1, _id: 1 } },
      { $limit: 5 },
    ]),
    preferredCategories.length
      ? Scheme.find({ $or: [{ category: { $in: preferredCategories } }, { audience: { $in: preferredCategories } }] }).sort({ createdAt: -1 }).limit(6).lean()
      : Promise.resolve([]),
  ]);
  const trendingSchemes = trendingIds.length
    ? await Scheme.find({ id: { $in: trendingIds.map((item) => item._id) } }).lean()
    : [];
  const schemesById = new Map(trendingSchemes.map((scheme) => [scheme.id, scheme]));
  const trending = trendingIds.map((item) => {
    const scheme = schemesById.get(item._id);
    return scheme ? { ...scheme, clicks: item.clicks } : null;
  }).filter(Boolean);
  const recommendations = preferredCategories.length ? recommended : (trending.length ? trending.slice(0, 6) : newest);
  return res.json({ newest, trending, recommended: recommendations, personalized: preferredCategories.length > 0, preferredCategories });
}
