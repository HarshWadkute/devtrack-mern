import dotenv from 'dotenv';
import { connectDB, disconnectDB } from './db.js';
import Issue from '../models/Issue.js';

dotenv.config();

const now = Date.now();
const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

const SAMPLE_ISSUES = [
  {
    title: 'Memory leak in WebSocket-free polling hook when switching routes',
    description:
      'Navigating rapidly between Dashboard and All Issues leaves background fetch timers active, causing stale state updates and warning logs in React.',
    category: 'Bug',
    priority: 'Critical',
    status: 'Closed',
    reporterName: 'Aarav Mehta',
    assignedTo: 'Harsh Wadkute',
    stepsToReproduce:
      '1. Open Dashboard.\n2. Immediately click All Issues before the stats request resolves.\n3. Check browser console for unmounted component state warnings.',
    expectedBehaviour: 'In-flight fetch requests should be aborted cleanly on component unmount.',
    actualBehaviour: 'Unmounted component logs state update warnings and retains timer references.',
    createdAt: hoursAgo(96),
    updatedAt: hoursAgo(72),
    resolutions: [
      {
        resolverName: 'Harsh Wadkute',
        rootCause: 'useEffect cleanup did not pass an AbortController signal to fetch.',
        solutionExplanation:
          'Added AbortController inside useEffect and ignored AbortError in the catch block so route transitions cancel pending requests.',
        codeSnippet: `useEffect(() => {\n  const controller = new AbortController();\n  loadData(controller.signal);\n  return () => controller.abort();\n}, []);`,
        referenceUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController',
        resolvedAt: hoursAgo(80),
        verification: {
          verifierName: 'Priya Nair',
          verificationNotes:
            'Verified across 20 rapid route switches in Chrome DevTools; zero console warnings and zero dangling requests.',
          verifiedAt: hoursAgo(72)
        }
      }
    ],
    comments: [
      {
        authorName: 'Aarav Mehta',
        text: 'Reproduced consistently on slow 3G throttling in Chrome.',
        createdAt: hoursAgo(92)
      },
      {
        authorName: 'Harsh Wadkute',
        text: 'AbortController fix applied and tested locally.',
        createdAt: hoursAgo(81)
      }
    ],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Aarav Mehta',
        details: 'Issue created with priority Critical in Bug category.',
        createdAt: hoursAgo(96)
      },
      {
        actionType: 'INVESTIGATION_STARTED',
        actorName: 'Harsh Wadkute',
        details: 'Investigation started (status moved from Open to In Progress).',
        createdAt: hoursAgo(90)
      },
      {
        actionType: 'RESOLUTION_SUBMITTED',
        actorName: 'Harsh Wadkute',
        details: 'Resolution #1 submitted.',
        createdAt: hoursAgo(80)
      },
      {
        actionType: 'VERIFIED_AND_CLOSED',
        actorName: 'Priya Nair',
        details: 'Verified and closed: Zero console warnings across rapid route switches.',
        createdAt: hoursAgo(72)
      }
    ]
  },
  {
    title: 'MongoDB regex search crashes when query contains unescaped parentheses',
    description:
      'Searching for "(auth)" or "[v2]" in the All Issues search bar throws a MongoServerError due to invalid regular expression syntax.',
    category: 'Bug',
    priority: 'High',
    status: 'Closed',
    reporterName: 'Sneha Kulkarni',
    assignedTo: 'Rohan Deshmukh',
    stepsToReproduce: '1. Go to All Issues.\n2. Type "(test" in the search box.\n3. Observe 500 error.',
    expectedBehaviour: 'Special characters in search queries should be treated as literal characters.',
    actualBehaviour: 'Backend throws an unhandled RegExp syntax error.',
    createdAt: hoursAgo(84),
    updatedAt: hoursAgo(60),
    resolutions: [
      {
        resolverName: 'Rohan Deshmukh',
        rootCause: 'User search input was passed directly to new RegExp() without escaping metacharacters.',
        solutionExplanation:
          'Added escapeRegex utility to escape [.*+?^${}()|[\\]\\\\] before constructing the case-insensitive RegExp.',
        codeSnippet: `export function escapeRegex(value) {\n  return String(value).replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');\n}`,
        referenceUrl: '',
        resolvedAt: hoursAgo(66),
        verification: {
          verifierName: 'Sneha Kulkarni',
          verificationNotes: 'Tested with "(test)", "[bug]", and "a+b" queries; all return 200 OK.',
          verifiedAt: hoursAgo(60)
        }
      }
    ],
    comments: [
      {
        authorName: 'Rohan Deshmukh',
        text: 'Added unit coverage for special characters in search.',
        createdAt: hoursAgo(67)
      }
    ],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Sneha Kulkarni',
        details: 'Issue created with priority High in Bug category.',
        createdAt: hoursAgo(84)
      },
      {
        actionType: 'INVESTIGATION_STARTED',
        actorName: 'Rohan Deshmukh',
        details: 'Investigation started (status moved from Open to In Progress).',
        createdAt: hoursAgo(75)
      },
      {
        actionType: 'RESOLUTION_SUBMITTED',
        actorName: 'Rohan Deshmukh',
        details: 'Resolution #1 submitted.',
        createdAt: hoursAgo(66)
      },
      {
        actionType: 'VERIFIED_AND_CLOSED',
        actorName: 'Sneha Kulkarni',
        details: 'Verified and closed: Special characters handled safely.',
        createdAt: hoursAgo(60)
      }
    ]
  },
  {
    title: 'Add keyboard shortcut / focus support for Knowledge Base search',
    description:
      'Developers frequently jump to the Knowledge Base during incident triage and want faster search focus without reaching for the mouse.',
    category: 'Improvement',
    priority: 'Low',
    status: 'Closed',
    reporterName: 'Vikram Joshi',
    assignedTo: 'Harsh Wadkute',
    stepsToReproduce: '1. Open Knowledge Base.\n2. Press "/" key.',
    expectedBehaviour: 'Search input receives focus when "/" is pressed outside form inputs.',
    actualBehaviour: 'No keyboard shortcut exists.',
    createdAt: hoursAgo(70),
    updatedAt: hoursAgo(48),
    resolutions: [
      {
        resolverName: 'Harsh Wadkute',
        rootCause: 'No keydown listener was bound on the Knowledge Base view.',
        solutionExplanation:
          'Added a scoped keydown handler that focuses the search input ref when "/" is pressed and target is not an input or textarea.',
        codeSnippet: `if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {\n  e.preventDefault();\n  searchInputRef.current?.focus();\n}`,
        referenceUrl: '',
        resolvedAt: hoursAgo(52),
        verification: {
          verifierName: 'Vikram Joshi',
          verificationNotes: 'Confirmed "/" focuses search and does not interfere with typing inside inputs.',
          verifiedAt: hoursAgo(48)
        }
      }
    ],
    comments: [],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Vikram Joshi',
        details: 'Issue created with priority Low in Improvement category.',
        createdAt: hoursAgo(70)
      },
      {
        actionType: 'INVESTIGATION_STARTED',
        actorName: 'Harsh Wadkute',
        details: 'Investigation started (status moved from Open to In Progress).',
        createdAt: hoursAgo(58)
      },
      {
        actionType: 'RESOLUTION_SUBMITTED',
        actorName: 'Harsh Wadkute',
        details: 'Resolution #1 submitted.',
        createdAt: hoursAgo(52)
      },
      {
        actionType: 'VERIFIED_AND_CLOSED',
        actorName: 'Vikram Joshi',
        details: 'Verified and closed: Shortcut works cleanly.',
        createdAt: hoursAgo(48)
      }
    ]
  },
  {
    title: 'Concurrent status update allows double resolution submission',
    description:
      'If two developers open the same In Progress issue and submit resolutions simultaneously, both resolutions are pushed instead of rejecting the stale transition.',
    category: 'Bug',
    priority: 'Critical',
    status: 'Resolved',
    reporterName: 'Priya Nair',
    assignedTo: 'Rohan Deshmukh',
    stepsToReproduce:
      '1. Open an In Progress issue in two tabs.\n2. Submit resolution in Tab A.\n3. Submit resolution in Tab B without refreshing.',
    expectedBehaviour: 'Tab B should receive HTTP 409 Conflict because status is already Resolved.',
    actualBehaviour: 'Both requests succeed if using read-modify-save.',
    createdAt: hoursAgo(50),
    updatedAt: hoursAgo(12),
    resolutions: [
      {
        resolverName: 'Rohan Deshmukh',
        rootCause: 'Controller used findById followed by save(), which lacked an atomic status precondition.',
        solutionExplanation:
          'Replaced save() with findOneAndUpdate({ _id, status: "In Progress" }, ...) so only one transition succeeds atomically.',
        codeSnippet: `const updated = await Issue.findOneAndUpdate(\n  { _id: id, status: 'In Progress' },\n  { $set: { status: 'Resolved' }, $push: { resolutions: newResolution } },\n  { new: true, runValidators: true }\n);`,
        referenceUrl: '',
        resolvedAt: hoursAgo(12)
      }
    ],
    comments: [
      {
        authorName: 'Priya Nair',
        text: 'Will verify this with a parallel Promise.all integration test.',
        createdAt: hoursAgo(10)
      }
    ],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Priya Nair',
        details: 'Issue created with priority Critical in Bug category.',
        createdAt: hoursAgo(50)
      },
      {
        actionType: 'INVESTIGATION_STARTED',
        actorName: 'Rohan Deshmukh',
        details: 'Investigation started (status moved from Open to In Progress).',
        createdAt: hoursAgo(30)
      },
      {
        actionType: 'RESOLUTION_SUBMITTED',
        actorName: 'Rohan Deshmukh',
        details: 'Resolution #1 submitted.',
        createdAt: hoursAgo(12)
      }
    ]
  },
  {
    title: 'Export filtered issue list to CSV for sprint retrospectives',
    description:
      'Engineering leads need a lightweight way to export the currently filtered issues table into CSV format for weekly triage reviews.',
    category: 'Feature',
    priority: 'Medium',
    status: 'Resolved',
    reporterName: 'Ananya Rao',
    assignedTo: 'Harsh Wadkute',
    stepsToReproduce: '1. Filter issues by priority High.\n2. Click Export CSV.',
    expectedBehaviour: 'Downloads a CSV file containing the filtered issue rows.',
    actualBehaviour: 'No export action is currently available.',
    createdAt: hoursAgo(44),
    updatedAt: hoursAgo(8),
    resolutions: [
      {
        resolverName: 'Harsh Wadkute',
        rootCause: 'No client-side CSV serialization helper existed for issue summaries.',
        solutionExplanation:
          'Implemented RFC 4180 escaping for issue fields and triggered a Blob download without adding external dependencies.',
        codeSnippet: `const escapeCsv = (val) => \`"\${String(val ?? '').replace(/"/g, '""')}"\`;`,
        referenceUrl: '',
        resolvedAt: hoursAgo(8)
      }
    ],
    comments: [],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Ananya Rao',
        details: 'Issue created with priority Medium in Feature category.',
        createdAt: hoursAgo(44)
      },
      {
        actionType: 'INVESTIGATION_STARTED',
        actorName: 'Harsh Wadkute',
        details: 'Investigation started (status moved from Open to In Progress).',
        createdAt: hoursAgo(20)
      },
      {
        actionType: 'RESOLUTION_SUBMITTED',
        actorName: 'Harsh Wadkute',
        details: 'Resolution #1 submitted.',
        createdAt: hoursAgo(8)
      }
    ]
  },
  {
    title: 'Pagination or virtualized list for large issue backlogs',
    description:
      'When the database grows beyond 500 issues, rendering all rows at once in All Issues slows down initial paint.',
    category: 'Improvement',
    priority: 'High',
    status: 'In Progress',
    reporterName: 'Karan Verma',
    assignedTo: 'Sneha Kulkarni',
    stepsToReproduce: '1. Seed 500+ issues.\n2. Open All Issues view.\n3. Measure DOM node count and paint time.',
    expectedBehaviour: 'Issue list renders smoothly under 100ms.',
    actualBehaviour: 'All issue cards render synchronously in one pass.',
    createdAt: hoursAgo(36),
    updatedAt: hoursAgo(6),
    resolutions: [],
    comments: [
      {
        authorName: 'Sneha Kulkarni',
        text: 'Profiling table rendering and evaluating page-size selector.',
        createdAt: hoursAgo(6)
      }
    ],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Karan Verma',
        details: 'Issue created with priority High in Improvement category.',
        createdAt: hoursAgo(36)
      },
      {
        actionType: 'INVESTIGATION_STARTED',
        actorName: 'Sneha Kulkarni',
        details: 'Investigation started (status moved from Open to In Progress).',
        createdAt: hoursAgo(14)
      },
      {
        actionType: 'COMMENT_ADDED',
        actorName: 'Sneha Kulkarni',
        details: 'Added a comment: "Profiling table rendering and evaluating page-size selector."',
        createdAt: hoursAgo(6)
      }
    ]
  },
  {
    title: 'CORS preflight fails when frontend runs on custom preview port',
    description:
      'Running Vite preview on port 4173 triggers a CORS error because CLIENT_URL only allows localhost:5173.',
    category: 'Bug',
    priority: 'Medium',
    status: 'In Progress',
    reporterName: 'Harsh Wadkute',
    assignedTo: 'Rohan Deshmukh',
    stepsToReproduce: '1. Run npm run preview in client/.\n2. Open http://localhost:4173.\n3. Observe CORS error in console.',
    expectedBehaviour: 'Comma-separated origins in CLIENT_URL should all be accepted.',
    actualBehaviour: 'Only a single origin string was passed to cors().',
    createdAt: hoursAgo(28),
    updatedAt: hoursAgo(5),
    resolutions: [],
    comments: [],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Harsh Wadkute',
        details: 'Issue created with priority Medium in Bug category.',
        createdAt: hoursAgo(28)
      },
      {
        actionType: 'INVESTIGATION_STARTED',
        actorName: 'Rohan Deshmukh',
        details: 'Investigation started (status moved from Open to In Progress).',
        createdAt: hoursAgo(5)
      }
    ]
  },
  {
    title: 'Date formatting inconsistency in Safari for activity timeline',
    description:
      'Activity timestamps sometimes show different locale formats across macOS Safari and Chrome when timezone offsets are omitted.',
    category: 'Bug',
    priority: 'High',
    status: 'Reopened',
    reporterName: 'Priya Nair',
    assignedTo: 'Harsh Wadkute',
    stepsToReproduce: '1. Open an issue in Safari.\n2. Inspect the Activity Timeline timestamps.',
    expectedBehaviour: 'Consistent ISO-parsed local date/time formatting across browsers.',
    actualBehaviour: 'Compact timestamps still wrap awkwardly on narrow mobile viewports.',
    createdAt: hoursAgo(64),
    updatedAt: hoursAgo(4),
    resolutions: [
      {
        resolverName: 'Harsh Wadkute',
        rootCause: 'Used default toLocaleString() without explicit options.',
        solutionExplanation: 'Standardized date formatting using Intl.DateTimeFormat with explicit dateStyle and timeStyle.',
        codeSnippet: `new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))`,
        referenceUrl: '',
        resolvedAt: hoursAgo(24),
        verification: {
          verifierName: 'Priya Nair',
          verificationNotes: 'Initial desktop check passed, but mobile layout still wraps.',
          verifiedAt: hoursAgo(18)
        }
      }
    ],
    comments: [
      {
        authorName: 'Priya Nair',
        text: 'Reopening because on 375px screens the timestamp overlaps the action badge.',
        createdAt: hoursAgo(4)
      }
    ],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Priya Nair',
        details: 'Issue created with priority High in Bug category.',
        createdAt: hoursAgo(64)
      },
      {
        actionType: 'INVESTIGATION_STARTED',
        actorName: 'Harsh Wadkute',
        details: 'Investigation started (status moved from Open to In Progress).',
        createdAt: hoursAgo(40)
      },
      {
        actionType: 'RESOLUTION_SUBMITTED',
        actorName: 'Harsh Wadkute',
        details: 'Resolution #1 submitted.',
        createdAt: hoursAgo(24)
      },
      {
        actionType: 'VERIFIED_AND_CLOSED',
        actorName: 'Priya Nair',
        details: 'Verified and closed: Initial desktop check passed.',
        createdAt: hoursAgo(18)
      },
      {
        actionType: 'REOPENED',
        actorName: 'Priya Nair',
        details: 'Reopened from Closed: Mobile viewport timestamp wraps awkwardly next to badge.',
        createdAt: hoursAgo(4)
      }
    ]
  },
  {
    title: 'Support filtering issues by assigned developer name',
    description:
      'Developers want a quick way to view all issues assigned to them without typing their full name in the general search box.',
    category: 'Feature',
    priority: 'Medium',
    status: 'Open',
    reporterName: 'Vikram Joshi',
    assignedTo: '',
    stepsToReproduce: '1. Navigate to All Issues.\n2. Look for an Assigned Developer filter.',
    expectedBehaviour: 'Can filter or search by assigned developer.',
    actualBehaviour: 'Search box matches assignedTo, but there is no dedicated quick filter.',
    createdAt: hoursAgo(16),
    updatedAt: hoursAgo(16),
    resolutions: [],
    comments: [],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Vikram Joshi',
        details: 'Issue created with priority Medium in Feature category.',
        createdAt: hoursAgo(16)
      }
    ]
  },
  {
    title: 'Rate-limit protection or payload size guard on comment endpoint',
    description:
      'Ensure oversized request bodies cannot exhaust Express JSON parser memory on public issue comment endpoints.',
    category: 'Improvement',
    priority: 'Critical',
    status: 'Open',
    reporterName: 'Ananya Rao',
    assignedTo: 'Karan Verma',
    stepsToReproduce: '1. Send a 1MB JSON payload to POST /api/issues/:id/comments.',
    expectedBehaviour: 'Request is rejected cleanly with 400/413.',
    actualBehaviour: 'Need explicit verification of express.json limit and schema bounds.',
    createdAt: hoursAgo(3),
    updatedAt: hoursAgo(3),
    resolutions: [],
    comments: [],
    activityHistory: [
      {
        actionType: 'CREATED',
        actorName: 'Ananya Rao',
        details: 'Issue created with priority Critical in Improvement category.',
        createdAt: hoursAgo(3)
      },
      {
        actionType: 'ASSIGNED',
        actorName: 'Ananya Rao',
        details: 'Assigned to Karan Verma.',
        createdAt: hoursAgo(3)
      }
    ]
  }
];

async function runSeed() {
  const shouldReset = process.argv.includes('--confirm-reset');

  await connectDB();

  const existingCount = await Issue.countDocuments();
  if (existingCount > 0 && !shouldReset) {
    console.log(
      `Database already contains ${existingCount} issue(s). Skipping seed to protect existing data.`
    );
    console.log('To clear existing issues and re-seed, run: node config/seed.js --confirm-reset');
    await disconnectDB();
    return;
  }

  if (shouldReset && existingCount > 0) {
    await Issue.deleteMany({});
    console.log(`Cleared ${existingCount} existing issue(s).`);
  }

  const inserted = await Issue.insertMany(SAMPLE_ISSUES);
  console.log(`Seeded ${inserted.length} realistic sample issues into ${Issue.db.name}.`);
  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
