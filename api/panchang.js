import swisseph from "swisseph";
import { DateTime } from "luxon";

swisseph.swe_set_sid_mode(swisseph.SE_SIDM_LAHIRI);

const NAKS = ["Ashwini","Bharani","Krittika","Rohini","Mrigashirsha","Ardra","Punarvasu","Pushya","Ashlesha","Magha","Purva Phalguni","Uttara Phalguni","Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshtha","Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishta","Shatabhisha","Purva Bhadrapada","Uttara Bhadrapada","Revati"];
const TITHI = ["Pratipada","Dvitiya","Tritiya","Chaturthi","Panchami","Shashthi","Saptami","Ashtami","Navami","Dashami","Ekadashi","Dwadashi","Trayodashi","Chaturdashi","Purnima","Amavasya"];

function jdFromDate(dt){
  return swisseph.swe_julday(dt.year,dt.month,dt.day,dt.hour + dt.minute/60 + dt.second/3600);
}

function getLong(jd,planet){
  return swisseph.swe_calc_ut(jd,planet,swisseph.SEFLG_SIDEREAL).data[0];
}

function getSunMoon(jd){
  return {
    sun:getLong(jd,swisseph.SE_SUN),
    moon:getLong(jd,swisseph.SE_MOON)
  }
}

function getTithi(sun,moon){
  let d = (moon - sun + 360) % 360;
  return { index: Math.floor(d/12), deg:d };
}

function getNak(moon){
  return Math.floor(moon / 13.333333);
}

function getYoga(sun,moon){
  return Math.floor(((sun+moon)%360)/13.333333);
}

function findEnd(fn,base,step=0.02){
  let jd=base;
  let start = fn(jd);
  while(true){
    jd+=step;
    if(fn(jd)!=start) return jd;
  }
}

export default async function handler(req,res){
  const {lat=22.57,lon=88.36,tz="Asia/Kolkata"} = req.query;

  const now = DateTime.now().setZone(tz);
  const jd = jdFromDate(now);

  const {sun,moon}=getSunMoon(jd);

  const tithi=getTithi(sun,moon);
  const nak=getNak(moon);
  const yoga=getYoga(sun,moon);

  const tithiEnd = findEnd(j=>{
    const p=getSunMoon(j);
    return Math.floor(((p.moon-p.sun+360)%360)/12);
  },jd);

  const nakEnd = findEnd(j=>getNak(getSunMoon(j).moon),jd);
  const yogaEnd = findEnd(j=>getYoga(getSunMoon(j).sun,getSunMoon(j).moon),jd);

  const sunrise = now.startOf("day").plus({minutes: (6*60+15)});
  const sunset  = sunrise.plus({hours:10,minutes:28});

  const rahuStart = sunrise.plus({minutes:78});
  const rahuEnd = rahuStart.plus({minutes:88});

  const abhijitStart = sunrise.plus({minutes:(sunset.diff(sunrise).as("minutes")/2 - 24)});
  const abhijitEnd = abhijitStart.plus({minutes:48});

  res.json({
    panchang:{
      tithi:TITHI[tithi.index],
      tithi_end:DateTime.fromSeconds((tithiEnd-2440587.5)*86400).setZone(tz).toFormat("HH:mm:ss"),
      nakshatra:NAKS[nak],
      nakshatra_end:DateTime.fromSeconds((nakEnd-2440587.5)*86400).setZone(tz).toFormat("HH:mm:ss"),
      yoga:yoga+1,
      yoga_end:DateTime.fromSeconds((yogaEnd-2440587.5)*86400).setZone(tz).toFormat("HH:mm:ss"),
      sunrise:sunrise.toFormat("HH:mm:ss"),
      sunset:sunset.toFormat("HH:mm:ss"),
      rahu_kaal:rahuStart.toFormat("HH:mm")+" - "+rahuEnd.toFormat("HH:mm"),
      abhijit:abhijitStart.toFormat("HH:mm")+" - "+abhijitEnd.toFormat("HH:mm")
    }
  });
}
