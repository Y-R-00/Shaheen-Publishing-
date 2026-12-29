import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from "recharts";

export function PublishingChart({ data }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="pubGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(217 91% 60%)" stopOpacity={0.55} />
              <stop offset="100%" stopColor="hsl(217 91% 60%)" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="failGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(262 83% 65%)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="hsl(262 83% 65%)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(220 30% 17%)" strokeDasharray="4 6" vertical={false} />
          <XAxis dataKey="day" stroke="hsl(215 20% 55%)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis stroke="hsl(215 20% 55%)" fontSize={11} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{
              background: "hsl(222 44% 6%)",
              border: "1px solid hsl(220 30% 20%)",
              borderRadius: 12,
              fontSize: 12,
              direction: "rtl",
            }}
            labelStyle={{ color: "hsl(210 40% 92%)" }}
          />
          <Area type="monotone" dataKey="published" name="منشور" stroke="hsl(217 91% 60%)" fill="url(#pubGrad)" strokeWidth={2.4} />
          <Area type="monotone" dataKey="failed" name="فاشل" stroke="hsl(262 83% 65%)" fill="url(#failGrad)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChannelPerformanceChart({ data }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="hsl(220 30% 17%)" strokeDasharray="4 6" vertical={false} />
          <XAxis dataKey="name" stroke="hsl(215 20% 55%)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis stroke="hsl(215 20% 55%)" fontSize={11} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            contentStyle={{
              background: "hsl(222 44% 6%)",
              border: "1px solid hsl(220 30% 20%)",
              borderRadius: 12,
              fontSize: 12,
              direction: "rtl",
            }}
          />
          <Bar dataKey="posts" name="منشورات" fill="hsl(217 91% 60%)" radius={[6, 6, 0, 0]} maxBarSize={34} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}