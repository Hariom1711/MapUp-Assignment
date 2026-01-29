
import { useState, useMemo, useEffect } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Battery,
  Car,
  Zap,
  TrendingUp,
  MapPin,
  Calendar,
  Upload,
  FileSpreadsheet,
  X,
  Download,
  AlertCircle,
  CheckCircle2,
  TrendingDown,
  Sparkles,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
} from "lucide-react";
import { evData, EVData } from "./data";

const COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#06b6d4",
  "#f97316",
];

function App() {
  const [selectedType, setSelectedType] = useState<string>("all");
  const [uploadedData, setUploadedData] = useState<EVData[] | null>(null);
  const [showUpload, setShowUpload] = useState<boolean>(true);
  const [uploadError, setUploadError] = useState<string>("");
  const [selectedYearRange, setSelectedYearRange] = useState<
    [number, number] | null
  >(null);
  const [selectedCounty, setSelectedCounty] = useState<string | null>(null);
  const [aiInsight, setAiInsight] = useState<string>("");
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  const activeData = uploadedData || evData;

  const filteredData = useMemo(() => {
    let data = activeData;

    if (selectedType !== "all") {
      data = data.filter((ev) => ev.evType === selectedType);
    }

    if (selectedYearRange) {
      data = data.filter(
        (ev) =>
          ev.modelYear >= selectedYearRange[0] &&
          ev.modelYear <= selectedYearRange[1],
      );
    }

    if (selectedCounty) {
      data = data.filter((ev) => ev.county === selectedCounty);
    }

    return data;
  }, [activeData, selectedType, selectedYearRange, selectedCounty]);

  const dataQuality = useMemo(() => {
    const zeroRangeCount = activeData.filter(
      (ev) => ev.electricRange === 0,
    ).length;
    const unknownEligibility = activeData.filter((ev) =>
      ev.cafvEligibility.toLowerCase().includes("unknown"),
    ).length;

    return {
      totalRecords: activeData.length,
      completeness: (
        ((activeData.length - zeroRangeCount) / activeData.length) *
        100
      ).toFixed(1),
      zeroRangeRecords: zeroRangeCount,
      unknownEligibility: unknownEligibility,
      qualityScore:
        100 - ((zeroRangeCount + unknownEligibility) / activeData.length) * 100,
    };
  }, [activeData]);

  const metrics = useMemo(() => {
    const totalVehicles = filteredData.length;
    const avgRange = Math.round(
      filteredData.reduce((sum, ev) => sum + ev.electricRange, 0) /
        totalVehicles,
    );
    const bevCount = filteredData.filter(
      (ev) => ev.evType === "Battery Electric Vehicle (BEV)",
    ).length;
    const phevCount = filteredData.filter(
      (ev) => ev.evType === "Plug-in Hybrid Electric Vehicle (PHEV)",
    ).length;
    const avgYear = Math.round(
      filteredData.reduce((sum, ev) => sum + ev.modelYear, 0) / totalVehicles,
    );

    return { totalVehicles, avgRange, bevCount, phevCount, avgYear };
  }, [filteredData]);

  const makeDistribution = useMemo(() => {
    const makeCounts: { [key: string]: number } = {};
    filteredData.forEach((ev) => {
      makeCounts[ev.make] = (makeCounts[ev.make] || 0) + 1;
    });
    return Object.entries(makeCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [filteredData]);

  const yearDistribution = useMemo(() => {
    const yearCounts: { [key: number]: number } = {};
    filteredData.forEach((ev) => {
      yearCounts[ev.modelYear] = (yearCounts[ev.modelYear] || 0) + 1;
    });
    const sorted = Object.entries(yearCounts)
      .map(([year, count]) => ({ year: parseInt(year), count }))
      .sort((a, b) => a.year - b.year);

    return sorted.map((item, index) => {
      if (index === 0) return { ...item, growth: 0 };
      const prevCount = sorted[index - 1].count;
      const growth = ((item.count - prevCount) / prevCount) * 100;
      return { ...item, growth: Math.round(growth) };
    });
  }, [filteredData]);

  const typeDistribution = useMemo(() => {
    const types: { [key: string]: number } = {};
    filteredData.forEach((ev) => {
      const shortType = ev.evType.includes("BEV") ? "BEV" : "PHEV";
      types[shortType] = (types[shortType] || 0) + 1;
    });
    return Object.entries(types).map(([name, value]) => ({ name, value }));
  }, [filteredData]);

  const rangeDistribution = useMemo(() => {
    const ranges = {
      "0-50": 0,
      "51-100": 0,
      "101-150": 0,
      "151-200": 0,
      "201-250": 0,
      "251-300": 0,
      "301+": 0,
    };

    filteredData.forEach((ev) => {
      const range = ev.electricRange;
      if (range <= 50) ranges["0-50"]++;
      else if (range <= 100) ranges["51-100"]++;
      else if (range <= 150) ranges["101-150"]++;
      else if (range <= 200) ranges["151-200"]++;
      else if (range <= 250) ranges["201-250"]++;
      else if (range <= 300) ranges["251-300"]++;
      else ranges["301+"]++;
    });

    return Object.entries(ranges).map(([range, count]) => ({ range, count }));
  }, [filteredData]);

  const countyDistribution = useMemo(() => {
    const counties: { [key: string]: number } = {};
    filteredData.forEach((ev) => {
      counties[ev.county] = (counties[ev.county] || 0) + 1;
    });
    return Object.entries(counties)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [filteredData]);

  const cafvDistribution = useMemo(() => {
    const cafv: { [key: string]: number } = {};
    filteredData.forEach((ev) => {
      const status = ev.cafvEligibility.includes("Eligible")
        ? "Eligible"
        : "Not Eligible";
      cafv[status] = (cafv[status] || 0) + 1;
    });
    return Object.entries(cafv).map(([name, value]) => ({ name, value }));
  }, [filteredData]);

  const marketEvolution = useMemo(() => {
    const evolution: {
      [key: number]: { year: number; BEV: number; PHEV: number };
    } = {};
    filteredData.forEach((ev) => {
      const year = ev.modelYear;
      if (!evolution[year]) {
        evolution[year] = { year, BEV: 0, PHEV: 0 };
      }
      const type = ev.evType.includes("BEV") ? "BEV" : "PHEV";
      evolution[year][type]++;
    });
    return Object.values(evolution).sort((a, b) => a.year - b.year);
  }, [filteredData]);

  const rangeByYear = useMemo(() => {
    const yearRanges: { [key: number]: { total: number; count: number } } = {};
    filteredData.forEach((ev) => {
      if (ev.electricRange > 0) {
        if (!yearRanges[ev.modelYear]) {
          yearRanges[ev.modelYear] = { total: 0, count: 0 };
        }
        yearRanges[ev.modelYear].total += ev.electricRange;
        yearRanges[ev.modelYear].count++;
      }
    });
    return Object.entries(yearRanges)
      .map(([year, data]) => ({
        year: parseInt(year),
        avgRange: Math.round(data.total / data.count),
      }))
      .sort((a, b) => a.year - b.year);
  }, [filteredData]);

  const insights = useMemo(() => {
    if (filteredData.length === 0) return null;

    const topMake = makeDistribution[0];
    const topCounty = countyDistribution[0];
    const recentYears = yearDistribution.slice(-3);
    const avgRecentGrowth =
      recentYears.length > 1
        ? recentYears.reduce(
            (sum, d, i, arr) =>
              i > 0
                ? sum + (d.count - arr[i - 1].count) / arr[i - 1].count
                : sum,
            0,
          ) /
          (recentYears.length - 1)
        : 0;

    const rangeImprovement =
      rangeByYear.length > 1
        ? ((rangeByYear[rangeByYear.length - 1].avgRange -
            rangeByYear[0].avgRange) /
            rangeByYear[0].avgRange) *
          100
        : 0;

    return {
      topManufacturer: topMake?.name || "N/A",
      topManufacturerShare: topMake
        ? ((topMake.value / metrics.totalVehicles) * 100).toFixed(1)
        : "0",
      recentGrowthRate: (avgRecentGrowth * 100).toFixed(1),
      dominantCounty: topCounty?.name || "N/A",
      dominantCountyShare: topCounty
        ? ((topCounty.value / metrics.totalVehicles) * 100).toFixed(1)
        : "0",
      rangeImprovement: rangeImprovement.toFixed(1),
      bevDominance: metrics.bevCount > metrics.phevCount,
      bevPercentage: ((metrics.bevCount / metrics.totalVehicles) * 100).toFixed(
        1,
      ),
    };
  }, [
    makeDistribution,
    yearDistribution,
    countyDistribution,
    metrics,
    rangeByYear,
    filteredData.length,
  ]);

  const exportToCSV = () => {
    const headers = Object.keys(filteredData[0]).join(",");
    const rows = filteredData
      .map((row) => Object.values(row).join(","))
      .join("\n");
    const csvContent = `${headers}\n${rows}`;

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ev-data-export-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError("");

    if (!file.name.endsWith(".csv")) {
      setUploadError("Please upload a CSV file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split("\n").filter((line) => line.trim());

        if (lines.length < 2) {
          setUploadError("CSV file appears to be empty");
          return;
        }

        const headers = lines[0]
          .split(",")
          .map((h) => h.trim().replace(/^\uFEFF/, ""));

        const fieldMapping: { [key: string]: string } = {
          "VIN (1-10)": "vin",
          VIN: "vin",
          vin: "vin",
          County: "county",
          county: "county",
          City: "city",
          city: "city",
          State: "state",
          state: "state",
          "Postal Code": "postalCode",
          PostalCode: "postalCode",
          postalCode: "postalCode",
          "Model Year": "modelYear",
          ModelYear: "modelYear",
          modelYear: "modelYear",
          Make: "make",
          make: "make",
          Model: "model",
          model: "model",
          "Electric Vehicle Type": "evType",
          "EV Type": "evType",
          evType: "evType",
          "Clean Alternative Fuel Vehicle (CAFV) Eligibility":
            "cafvEligibility",
          "CAFV Eligibility": "cafvEligibility",
          cafvEligibility: "cafvEligibility",
          "Electric Range": "electricRange",
          ElectricRange: "electricRange",
          electricRange: "electricRange",
          "Base MSRP": "baseMSRP",
          BaseMSRP: "baseMSRP",
          baseMSRP: "baseMSRP",
          "Legislative District": "legislativeDistrict",
          LegislativeDistrict: "legislativeDistrict",
          legislativeDistrict: "legislativeDistrict",
          "Vehicle Location": "vehicleLocation",
          VehicleLocation: "vehicleLocation",
          vehicleLocation: "vehicleLocation",
          "Electric Utility": "electricUtility",
          ElectricUtility: "electricUtility",
          electricUtility: "electricUtility",
          "2020 Census Tract": "censusTract",
          "Census Tract": "censusTract",
          censusTract: "censusTract",
        };

        const headerMap: { [key: number]: string } = {};
        headers.forEach((header, index) => {
          if (fieldMapping[header]) {
            headerMap[index] = fieldMapping[header];
          }
        });

        const requiredFields = [
          "vin",
          "county",
          "city",
          "state",
          "postalCode",
          "modelYear",
          "make",
          "model",
          "evType",
          "cafvEligibility",
          "electricRange",
        ];
        const foundFields = Object.values(headerMap);
        const missingFields = requiredFields.filter(
          (field) => !foundFields.includes(field),
        );

        if (missingFields.length > 0) {
          setUploadError(
            `Missing required fields: ${missingFields.join(", ")}`,
          );
          return;
        }

        const data: EVData[] = [];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          if (!line.trim()) continue;

          const values = line.split(",").map((v) => v.trim());
          if (values.length < 5) continue;

          const row: any = {};
          values.forEach((value, index) => {
            if (headerMap[index]) {
              row[headerMap[index]] = value;
            }
          });

          if (row.vin && row.county && row.make) {
            data.push({
              vin: row.vin || "",
              county: row.county || "",
              city: row.city || "",
              state: row.state || "",
              postalCode: row.postalCode || "",
              modelYear: parseInt(row.modelYear) || 0,
              make: row.make || "",
              model: row.model || "",
              evType: row.evType || "",
              cafvEligibility: row.cafvEligibility || "",
              electricRange: parseInt(row.electricRange) || 0,
              baseMSRP: parseInt(row.baseMSRP) || 0,
              legislativeDistrict: row.legislativeDistrict || "",
              vehicleLocation: row.vehicleLocation || "",
              electricUtility: row.electricUtility || "",
              censusTract: row.censusTract || "",
            });
          }
        }

        if (data.length === 0) {
          setUploadError("No valid data found in CSV file");
          return;
        }

        setUploadedData(data);
        setShowUpload(false);
      } catch (error) {
        setUploadError("Error parsing CSV file. Please check the format.");
      }
    };

    reader.readAsText(file);
  };

  const handleUseSampleData = () => {
    setUploadedData(null);
    setShowUpload(false);
  };

  const handleResetUpload = () => {
    setUploadedData(null);
    setShowUpload(true);
    setUploadError("");
    setSelectedType("all");
    setSelectedYearRange(null);
    setSelectedCounty(null);
  };

  const clearFilters = () => {
    setSelectedType("all");
    setSelectedYearRange(null);
    setSelectedCounty(null);
  };

  const runAIAnalysis = async () => {
    setAiLoading(true);
    try {
      const res = await fetch("/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metrics,
          insights,
          yearDistribution,
          rangeByYear,
          makeDistribution,
          countyDistribution,
          dataQuality,
        }),
      });

      const data = await res.json();
      setAiInsight(data.insight);
    } catch (error) {
      setAiInsight("AI analysis failed.");
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (!showUpload && filteredData.length > 0) {
      runAIAnalysis();
    }
  }, [selectedType, selectedCounty, selectedYearRange, uploadedData]);

  const MetricCard = ({ icon: Icon, title, value, subtitle, trend, color }: any) => (
    <div className="group bg-gradient-to-br from-slate-800/80 to-slate-800/40 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-blue-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10 hover:-translate-y-1">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-slate-400 text-sm font-medium mb-2">{title}</p>
          <p className="text-4xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">
            {value}
          </p>
          {subtitle && (
            <p className="text-slate-500 text-sm mt-1">{subtitle}</p>
          )}
          {trend !== undefined && (
            <div
              className={`flex items-center gap-1.5 mt-3 text-sm font-medium ${trend > 0 ? "text-emerald-400" : "text-rose-400"}`}
            >
              {trend > 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              <span>{Math.abs(trend)}% vs last period</span>
            </div>
          )}
        </div>
        <div className={`bg-gradient-to-br ${color} p-4 rounded-xl group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-7 h-7 text-white" />
        </div>
      </div>
    </div>
  );

  // Upload Screen
  if (showUpload) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-4xl w-full">
          <div className="text-center mb-12">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-blue-500 blur-3xl opacity-30 animate-pulse"></div>
                <div className="relative bg-gradient-to-br from-blue-500 to-purple-600 p-6 rounded-3xl">
                  <Zap className="w-20 h-20 text-white" />
                </div>
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-4">
              <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                EV Analytics Platform
              </span>
            </h1>
            <p className="text-slate-300 text-xl">
              Advanced intelligence for electric vehicle data
            </p>
          </div>

          <div className="bg-slate-800/30 backdrop-blur-xl rounded-3xl p-8 border border-slate-700/50 shadow-2xl">
            <div className="mb-8">
              <label className="block">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl blur opacity-30 group-hover:opacity-50 transition duration-300"></div>
                  <div className="relative w-full border-2 border-dashed border-slate-600 rounded-2xl p-12 hover:border-blue-500 transition-colors cursor-pointer bg-slate-900/50">
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleFileUpload}
                      className="hidden"
                      id="csv-upload"
                    />
                    <label htmlFor="csv-upload" className="cursor-pointer">
                      <div className="flex flex-col items-center">
                        <div className="bg-blue-500/20 p-4 rounded-2xl mb-4">
                          <Upload className="w-12 h-12 text-blue-400" />
                        </div>
                        <p className="text-xl font-semibold text-white mb-2">
                          Upload Your CSV File
                        </p>
                        <p className="text-sm text-slate-400 text-center max-w-md">
                          Drop your electric vehicle dataset here or click to browse
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </label>

              {uploadError && (
                <div className="mt-6 p-5 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-4 backdrop-blur-sm">
                  <AlertCircle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-red-400 font-medium mb-1">Upload Error</p>
                    <p className="text-red-300/80 text-sm">{uploadError}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="relative my-10">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-700"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-6 py-2 bg-slate-800 text-slate-400 rounded-full border border-slate-700">
                  OR
                </span>
              </div>
            </div>

            <button
              onClick={handleUseSampleData}
              className="w-full bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700 text-white font-semibold py-5 px-6 rounded-2xl transition-all shadow-lg hover:shadow-2xl hover:shadow-purple-500/30 flex items-center justify-center gap-3 group"
            >
              <FileSpreadsheet className="w-6 h-6 group-hover:scale-110 transition-transform" />
              <span className="text-lg">Explore Sample Dataset</span>
            </button>

            <div className="mt-8 p-6 bg-slate-900/50 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-400" />
                Required CSV Fields
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm text-slate-400">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-blue-400 rounded-full"></div>
                  VIN, County, City, State
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-purple-400 rounded-full"></div>
                  Postal Code, Model Year
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-pink-400 rounded-full"></div>
                  Make, Model, EV Type
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></div>
                  CAFV Eligibility, Range
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Dashboard Screen
  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 md:p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-3 rounded-2xl">
              <Zap className="w-10 h-10 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                EV Analytics Dashboard
              </h1>
              <p className="text-slate-400 text-sm mt-1 flex items-center gap-2">
                <Activity className="w-4 h-4" />
                {uploadedData
                  ? `Custom Dataset • ${activeData.length.toLocaleString()} records`
                  : `Sample Dataset • ${activeData.length.toLocaleString()} records`}
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={exportToCSV}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 transition-all shadow-lg hover:shadow-emerald-500/30 font-medium"
            >
              <Download className="w-5 h-5" />
              <span className="hidden md:inline">Export</span>
            </button>
            <button
              onClick={handleResetUpload}
              className="bg-slate-800 hover:bg-slate-700 text-white px-5 py-3 rounded-xl border border-slate-700 flex items-center gap-2 transition-all font-medium"
            >
              <X className="w-5 h-5" />
              <span className="hidden md:inline">Change Data</span>
            </button>
          </div>
        </div>

        {/* Data Quality Indicator */}
        <div className="bg-gradient-to-r from-slate-800/50 to-slate-800/30 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500/20 p-3 rounded-xl">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <p className="text-base font-semibold text-white">
                Data Quality Score: {dataQuality.qualityScore.toFixed(1)}%
              </p>
              <p className="text-sm text-slate-400">
                {dataQuality.zeroRangeRecords.toLocaleString()} records with missing range data
              </p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <div className="text-right">
              <p className="text-xs text-slate-500">Completeness</p>
              <p className="text-lg font-bold text-white">{dataQuality.completeness}%</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Total Records</p>
              <p className="text-lg font-bold text-white">{dataQuality.totalRecords.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Filter Controls */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="text-sm font-medium text-slate-300 mb-2 block flex items-center gap-2">
                <Car className="w-4 h-4" />
                Vehicle Type
              </label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="bg-slate-900/80 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-full transition-all"
              >
                <option value="all">All Types</option>
                <option value="Battery Electric Vehicle (BEV)">
                  Battery Electric (BEV)
                </option>
                <option value="Plug-in Hybrid Electric Vehicle (PHEV)">
                  Plug-in Hybrid (PHEV)
                </option>
              </select>
            </div>

            {(selectedType !== "all" ||
              selectedYearRange ||
              selectedCounty) && (
              <button
                onClick={clearFilters}
                className="mt-6 px-6 py-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 rounded-xl text-sm font-medium transition-all shadow-lg"
              >
                Clear All Filters
              </button>
            )}
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            icon={Car}
            title="Total Vehicles"
            value={metrics.totalVehicles.toLocaleString()}
            subtitle="Registered EVs"
            color="from-blue-500 to-blue-600"
          />
          <MetricCard
            icon={Battery}
            title="Avg. Electric Range"
            value={`${metrics.avgRange} mi`}
            subtitle="Average across fleet"
            color="from-amber-500 to-orange-600"
          />
          <MetricCard
            icon={TrendingUp}
            title="BEV vs PHEV"
            value={`${metrics.bevCount}:${metrics.phevCount}`}
            subtitle={`${Math.round((metrics.bevCount / metrics.totalVehicles) * 100)}% are BEV`}
            color="from-emerald-500 to-teal-600"
          />
          <MetricCard
            icon={Calendar}
            title="Average Year"
            value={metrics.avgYear}
            subtitle="Fleet average model year"
            color="from-purple-500 to-pink-600"
          />
        </div>

        {/* AI Insights - Redesigned */}
        <div className="relative">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-3xl blur opacity-20"></div>
          <div className="relative bg-gradient-to-br from-slate-800/90 to-slate-900/90 backdrop-blur-xl rounded-3xl p-8 border border-slate-700/50">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-3 rounded-xl">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-white">AI-Powered Insights</h2>
              {aiLoading && (
                <div className="ml-auto flex items-center gap-2 text-sm text-slate-400">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  Analyzing...
                </div>
              )}
            </div>

            {aiLoading ? (
              <div className="space-y-4">
                <div className="h-4 bg-slate-700/50 rounded-full w-3/4 animate-pulse"></div>
                <div className="h-4 bg-slate-700/50 rounded-full w-full animate-pulse"></div>
                <div className="h-4 bg-slate-700/50 rounded-full w-5/6 animate-pulse"></div>
              </div>
            ) : aiInsight ? (
              <div className="prose prose-invert max-w-none">
                <div className="bg-slate-900/50 rounded-2xl p-6 border border-slate-700/50">
                  <pre className="whitespace-pre-wrap text-slate-200 text-base leading-relaxed font-normal">
                    {aiInsight}
                  </pre>
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-center py-8">
                AI analysis will appear here
              </p>
            )}
          </div>
        </div>

        {/* Dynamic Insights */}
        {insights && (
          <div className="bg-gradient-to-br from-blue-900/20 via-purple-900/20 to-pink-900/20 backdrop-blur-sm rounded-3xl p-8 border border-blue-500/20">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-2.5 rounded-xl">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Key Market Insights
              </span>
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-slate-800/40 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/50 hover:border-blue-500/50 transition-all">
                  <div className="flex items-start gap-4">
                    <span className="text-3xl">🏆</span>
                    <div>
                      <p className="text-slate-400 text-sm mb-1">Market Leader</p>
                      <p className="text-white text-lg font-semibold">
                        {insights.topManufacturer}
                      </p>
                      <p className="text-blue-400 text-sm mt-1">
                        {insights.topManufacturerShare}% market share
                      </p>
                    </div>
                  </div>
                </div>
                <div className="bg-slate-800/40 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/50 hover:border-purple-500/50 transition-all">
                  <div className="flex items-start gap-4">
                    <span className="text-3xl">⚡</span>
                    <div>
                      <p className="text-slate-400 text-sm mb-1">Vehicle Preference</p>
                      <p className="text-white text-lg font-semibold">
                        {insights.bevDominance ? "BEV Leading" : "PHEV Leading"}
                      </p>
                      <p className="text-purple-400 text-sm mt-1">
                        {insights.bevPercentage}% of registrations
                      </p>
                    </div>
                  </div>
                </div>
                <div className="bg-slate-800/40 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/50 hover:border-emerald-500/50 transition-all">
                  <div className="flex items-start gap-4">
                    <span className="text-3xl">📈</span>
                    <div>
                      <p className="text-slate-400 text-sm mb-1">Growth Rate</p>
                      <p className="text-white text-lg font-semibold">
                        {insights.recentGrowthRate}%
                      </p>
                      <p className="text-emerald-400 text-sm mt-1">
                        Year-over-year increase
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="bg-slate-800/40 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/50 hover:border-amber-500/50 transition-all">
                  <div className="flex items-start gap-4">
                    <span className="text-3xl">🔋</span>
                    <div>
                      <p className="text-slate-400 text-sm mb-1">Range Improvement</p>
                      <p className="text-white text-lg font-semibold">
                        +{insights.rangeImprovement}%
                      </p>
                      <p className="text-amber-400 text-sm mt-1">
                        Battery technology advancement
                      </p>
                    </div>
                  </div>
                </div>
                <div className="bg-slate-800/40 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/50 hover:border-pink-500/50 transition-all">
                  <div className="flex items-start gap-4">
                    <span className="text-3xl">📍</span>
                    <div>
                      <p className="text-slate-400 text-sm mb-1">Top County</p>
                      <p className="text-white text-lg font-semibold">
                        {insights.dominantCounty}
                      </p>
                      <p className="text-pink-400 text-sm mt-1">
                        {insights.dominantCountyShare}% of registrations
                      </p>
                    </div>
                  </div>
                </div>
                <div className="bg-slate-800/40 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/50 hover:border-cyan-500/50 transition-all">
                  <div className="flex items-start gap-4">
                    <span className="text-3xl">✅</span>
                    <div>
                      <p className="text-slate-400 text-sm mb-1">Environmental Impact</p>
                      <p className="text-white text-lg font-semibold">
                        High CAFV Eligibility
                      </p>
                      <p className="text-cyan-400 text-sm mt-1">
                        Strong environmental benefits
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Market Evolution */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition-all">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
              Market Evolution (BEV vs PHEV)
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={marketEvolution}>
                <defs>
                  <linearGradient id="colorBEV" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorPHEV" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "12px",
                  }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="BEV"
                  stackId="1"
                  stroke="#3b82f6"
                  fill="url(#colorBEV)"
                />
                <Area
                  type="monotone"
                  dataKey="PHEV"
                  stackId="1"
                  stroke="#8b5cf6"
                  fill="url(#colorPHEV)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Average Range by Year */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition-all">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Battery className="w-5 h-5 text-amber-500" />
              Average Range Evolution
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={rangeByYear}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "12px",
                  }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Line
                  type="monotone"
                  dataKey="avgRange"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  dot={{ fill: "#f59e0b", r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Year-over-Year Growth */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition-all">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-purple-500" />
              Year-over-Year Growth Rate
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={yearDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "12px",
                  }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Bar dataKey="growth" fill="#8b5cf6" radius={[8, 8, 0, 0]}>
                  {yearDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.growth >= 0 ? "#10b981" : "#ef4444"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Vehicle Make Distribution */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition-all">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Car className="w-5 h-5 text-blue-500" />
              Top 10 Manufacturers
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={makeDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "12px",
                  }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* EV Type Distribution */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition-all">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-emerald-500" />
              Vehicle Type Distribution
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={typeDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {typeDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Electric Range Distribution */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition-all">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Battery className="w-5 h-5 text-amber-500" />
              Range Distribution (miles)
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={rangeDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="range" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "12px",
                  }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Bar dataKey="count" fill="#f59e0b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* County Distribution */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition-all">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-rose-500" />
              Top 10 Counties
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={countyDistribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" stroke="#94a3b8" />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#94a3b8"
                  width={100}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "12px",
                  }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Bar
                  dataKey="value"
                  fill="#ec4899"
                  radius={[0, 8, 8, 0]}
                  onClick={(data) => setSelectedCounty(data.name)}
                  style={{ cursor: "pointer" }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* CAFV Eligibility */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition-all">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-cyan-500" />
              CAFV Eligibility
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={cafvDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {cafvDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === 0 ? "#10b981" : "#ef4444"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-slate-500 text-sm py-8 border-t border-slate-800/50">
          <p className="flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4" />
            {uploadedData
              ? "Custom Data Analysis"
              : "Sample Data from Electric Vehicle Population Dataset"}{" "}
            | Dashboard built with React, TypeScript & Recharts
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
