import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Calendar, Users, Award, ExternalLink, Bookmark, Filter } from 'lucide-react';
import api from '../api/client';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';

const HackathonDiscovery = () => {
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    fetchHackathons();
  }, []);

  const fetchHackathons = async (query = '') => {
    setLoading(true);
    try {
      const endpoint = query
        ? `/api/hackathons/search?q=${encodeURIComponent(query)}`
        : '/api/hackathons';
      const res = await api.get(endpoint);
      if (res.data?.success && Array.isArray(res.data.hackathons)) {
        setHackathons(res.data.hackathons);
      } else if (Array.isArray(res.data)) {
        setHackathons(res.data);
      } else {
        setHackathons([]);
      }
    } catch (err) {
      console.error('Failed to load hackathons:', err);
      setHackathons([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchHackathons(searchQuery);
  };

  const filteredHackathons = hackathons.filter((h) => {
    if (statusFilter === 'ALL') return true;
    return h.status === statusFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <Badge color="purple" size="md" className="mb-2">
            Discovery Hub
          </Badge>
          <h1 className="text-3xl font-extrabold text-slate-100">Browse Hackathons</h1>
          <p className="text-sm text-slate-400 mt-1">
            Discover upcoming challenges, problem statements, and form your team.
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-md w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search hackathons, themes, skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
            />
          </div>
          <Button type="submit" variant="primary" size="md">
            Search
          </Button>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
        {['ALL', 'UPCOMING', 'ONGOING', 'COMPLETED'].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-4 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              statusFilter === status
                ? 'bg-violet-600 text-white font-semibold'
                : 'glass text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner text="Searching hackathons across clusters..." size="lg" />
      ) : filteredHackathons.length === 0 ? (
        <EmptyState
          title="No Hackathons Found"
          description="Try adjusting your search criteria or check back later for newly announced hackathons."
          actionLabel="Clear Search"
          onAction={() => {
            setSearchQuery('');
            fetchHackathons('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHackathons.map((hackathon) => {
            const hId = hackathon._id || hackathon.id;
            return (
              <Card
                key={hId}
                hover
                className="flex flex-col justify-between border-slate-800/80 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <Badge
                      color={
                        hackathon.status === 'ONGOING'
                          ? 'green'
                          : hackathon.status === 'UPCOMING'
                          ? 'blue'
                          : 'yellow'
                      }
                      size="sm"
                    >
                      {hackathon.status || 'ACTIVE'}
                    </Badge>
                    <span className="text-xs text-slate-500 font-mono">
                      {hackathon.organizer || 'Community'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-100 group-hover:text-violet-400 transition-colors line-clamp-1 mb-2">
                    {hackathon.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                    {hackathon.description}
                  </p>

                  {/* Themes / Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-6">
                    {(hackathon.themes || hackathon.requiredSkills || [])
                      .slice(0, 3)
                      .map((t, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[11px] text-slate-300"
                        >
                          {t}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {hackathon.eventStartDate
                        ? new Date(hackathon.eventStartDate).toLocaleDateString()
                        : 'Dates TBA'}
                    </span>
                  </div>

                  <Link to={`/hackathons/${hId}`}>
                    <Button variant="ghost" size="sm" icon={ExternalLink}>
                      Details
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HackathonDiscovery;
