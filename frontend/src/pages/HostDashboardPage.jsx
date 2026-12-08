import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/common/Navbar.jsx';
import CreateGroupModal from '../components/forms/CreateGroupModal.jsx';
import Badge from '../components/common/Badge.jsx';
import Button from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { Skeleton, SkeletonCard } from '../components/common/Skeleton.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/date.js';
import {
  Plus,
  Users,
  Calendar,
  Layers,
  ChevronRight,
  Home,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  m,
  Stagger,
  CountUp,
  AnimatedProgressBar,
  Reveal,
} from '../motion/index.js';
import { listItem } from '../motion/variants.js';

export default function HostDashboardPage() {
  const { user } = useAuth();
  const [hostedGroups, setHostedGroups] = useState([]);
  const [memberGroups, setMemberGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/groups');
      if (res.success) {
        setHostedGroups(res.data.hosted || []);
        setMemberGroups(res.data.member || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load your groups.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const totalActive = hostedGroups.filter((g) => g.status === 'active').length;
  const totalSettled = hostedGroups.filter((g) => g.status === 'settled').length;

  return (
    <div className="min-h-screen bg-background text-text flex flex-col transition-colors">
      <Navbar onOpenNewGroup={() => setIsCreateOpen(true)} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Welcome & Stats Row */}
        <Reveal className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Household & Spaces
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-light text-text tracking-tight mt-1 leading-tight">
              Welcome back, {user?.name?.split(' ')[0]} 👋
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-1">
              Manage your shared spaces, track individual bills, and monitor member payments.
            </p>
          </div>

          <Button
            onClick={() => setIsCreateOpen(true)}
            variant="primary"
            size="md"
            iconLeft={<Plus className="w-4 h-4 font-bold" />}
          >
            Create Space
          </Button>
        </Reveal>

        {/* At-a-glance strip — one panel, not three equal cards. "Hosted
            Spaces" is the count that matters here, so it takes the wide
            left side; Active and Settled sit as two quieter rows on the
            right with their progress bars. */}
        {loading ? (
          <Skeleton className="h-[132px] w-full" />
        ) : (
          <div className="bg-surface rounded-[20px] shadow-low p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-0">
            <div className="sm:flex-[1.4] sm:pr-8 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-primary" />
                Hosted Spaces
              </span>
              <strong className="block mt-1 text-3xl sm:text-4xl font-black font-mono tabular-nums text-text">
                <CountUp value={hostedGroups.length} />
              </strong>
              <p className="text-xs text-text-muted mt-1">Spaces organized by you</p>
            </div>

            <div className="sm:flex-1 sm:border-l sm:border-border sm:pl-8 space-y-4">
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-text-muted flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-primary" />
                    Active Spaces
                  </span>
                  <strong className="font-mono tabular-nums text-base font-extrabold text-primary">
                    <CountUp value={totalActive} />
                  </strong>
                </div>
                <p className="text-[11px] text-text-muted mt-0.5">Currently tracking expenses</p>
                <AnimatedProgressBar
                  percent={hostedGroups.length > 0 ? (totalActive / hostedGroups.length) * 100 : 0}
                />
              </div>

              <div className="pt-4 border-t border-border">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-text-muted flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                    Settled Spaces
                  </span>
                  <strong className="font-mono tabular-nums text-base font-extrabold text-text">
                    <CountUp value={totalSettled} />
                  </strong>
                </div>
                <p className="text-[11px] text-text-muted mt-0.5">Fully settled &amp; locked ledgers</p>
                <AnimatedProgressBar
                  tone="amber"
                  percent={hostedGroups.length > 0 ? (totalSettled / hostedGroups.length) * 100 : 0}
                />
              </div>
            </div>
          </div>
        )}

        {/* Error State with Retry */}
        {error && (
          <ErrorState
            title="Failed to load hosted groups"
            error={error}
            onRetry={fetchGroups}
            className="my-4"
          />
        )}

        {/* Hosted Groups Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium text-text tracking-tight flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              Spaces Hosted by You
            </h2>
            <span className="text-xs text-text-muted font-medium">
              {hostedGroups.length} total
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SkeletonCard count={2} />
            </div>
          ) : hostedGroups.length === 0 ? (
            <EmptyState
              icon={<Users className="w-6 h-6 text-text-muted" />}
              ripple
              title="No spaces created yet"
              description="Create a space for your apartment, shared room, trip, or household bills."
              actionText="Create Space"
              actionIcon={<Plus className="w-3.5 h-3.5" />}
              onAction={() => setIsCreateOpen(true)}
            />
          ) : (
            <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {hostedGroups.map((g) => (
                <m.div key={g.id} variants={listItem}>
                  <Link to={`/groups/${g.id}`} className="group block h-full">
                    <Card hover elevation="low" tint="neutral" className="h-full flex flex-col justify-between space-y-4 p-5 transition-colors">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-medium text-lg text-text group-hover:text-primary transition truncate tracking-tight min-w-0">
                            {g.name}
                          </h3>
                          <Badge
                            variant={g.status === 'active' ? 'active' : 'settled'}
                            size="xs"
                            showIcon
                          >
                            {g.status === 'active' ? 'Active' : 'Settled'}
                          </Badge>
                        </div>
                        {g.description ? (
                          <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                            {g.description}
                          </p>
                        ) : (
                          <p className="text-xs text-text-muted italic">
                            Household billing & expense tracker
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-border text-xs text-text-muted">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-text-muted" />
                          {formatDate(g.date)}
                        </span>
                        <span className="font-semibold text-primary transition flex items-center gap-1 text-xs">
                          Open Dashboard
                          <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>
                    </Card>
                  </Link>
                </m.div>
              ))}
            </Stagger>
          )}
        </section>

        {/* Member Groups Section (Friend Profile) */}
        {memberGroups.length > 0 && (
          <section className="space-y-4 pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium text-text tracking-tight flex items-center gap-2">
                <Users className="w-4 h-4 text-info" />
                Spaces You Belong To
              </h2>
              <span className="text-xs text-text-muted font-medium">
                {memberGroups.length} spaces
              </span>
            </div>

            <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {memberGroups.map((g) => (
                <m.div key={g.id} variants={listItem}>
                  <Link to={`/groups/${g.id}`} className="group block h-full">
                    <Card hover elevation="low" tint="neutral" className="h-full flex flex-col justify-between space-y-3 p-5 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-medium text-base text-text group-hover:text-info transition truncate tracking-tight min-w-0">
                          {g.name}
                        </h3>
                        <Badge variant="info" size="xs">
                          Member
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-text-muted">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-text-muted" />
                          {formatDate(g.date)}
                        </span>
                        <span className="font-semibold text-info transition flex items-center gap-1 text-xs">
                          View Statement
                          <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>
                    </Card>
                  </Link>
                </m.div>
              ))}
            </Stagger>
          </section>
        )}
      </main>

      <CreateGroupModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onGroupCreated={(newGroup) => {
          setHostedGroups((prev) => [newGroup, ...prev]);
        }}
      />
    </div>
  );
}
