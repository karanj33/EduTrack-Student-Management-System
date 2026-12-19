import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = { Present: '#1735b3', Absent: '#f87171', Late: '#f59e0b', Leave: '#38bdf8' };

/** Present vs absent distribution (donut chart). */
const PresentAbsentChart = ({ data }) => (
  <ResponsiveContainer width="100%" height={280}>
    <PieChart>
      <Pie data={data} dataKey="value" nameKey="name" innerRadius={70} outerRadius={100} paddingAngle={3}>
        {data.map((entry) => (
          <Cell key={entry.name} fill={COLORS[entry.name] || '#94a3b8'} />
        ))}
      </Pie>
      <Tooltip />
      <Legend />
    </PieChart>
  </ResponsiveContainer>
);

export default PresentAbsentChart;
